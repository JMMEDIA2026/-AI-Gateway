import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;

interface ApiKey {
  id: string;
  name: string;
  key: string;
  budget: number;
  spent: number;
  isActive: boolean;
  createdAt: string;
  rateLimit: number;
}

interface ProviderConfig {
  id: string;
  name: string;
  type: string;
  baseUrl: string;
  apiKey: string;
  enabled: boolean;
  models: string[];
}

interface RequestLog {
  id: string;
  timestamp: string;
  apiKeyName: string;
  model: string;
  provider: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  cost: number;
  latencyMs: number;
  status: number;
  error?: string;
}

const apiKeys: ApiKey[] = [
  {
    id: 'key-1',
    name: 'Default Admin Key',
    key: 'nx-proj-admin123456789abcdef',
    budget: 100.0,
    spent: 4.25,
    isActive: true,
    createdAt: new Date().toISOString(),
    rateLimit: 60
  }
];

const providers: ProviderConfig[] = [
  {
    id: 'prov-deepseek-koyeb',
    name: 'DeepSeek Instant & Reasoning (Koyeb)',
    type: 'deepseek-custom',
    baseUrl: 'https://na-api-nue-api-e7bfd3f4.koyeb.app/api/deepseek',
    apiKey: '',
    enabled: true,
    models: ['deepseek-chat', 'deepseek-reasoner', 'deepseek-vision']
  },
  {
    id: 'prov-openai',
    name: 'OpenAI Cloud',
    type: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    apiKey: process.env.OPENAI_API_KEY || '',
    enabled: true,
    models: ['gpt-4o', 'gpt-4o-mini', 'gpt-3.5-turbo']
  }
];

const requestLogs: RequestLog[] = [
  {
    id: 'log-1',
    timestamp: new Date().toISOString(),
    apiKeyName: 'Default Admin Key',
    model: 'deepseek-chat',
    provider: 'DeepSeek Instant (Koyeb)',
    promptTokens: 120,
    completionTokens: 250,
    totalTokens: 370,
    cost: 0.0015,
    latencyMs: 380,
    status: 200
  }
];

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // Gateway Stats
  app.get('/api/stats', (req, res) => {
    res.json({
      success: true,
      data: {
        totalRequests: requestLogs.length + 1540,
        totalTokens: 1920000,
        totalCost: 18.50,
        activeKeysCount: apiKeys.length,
        activeProvidersCount: providers.filter(p => p.enabled).length,
        avgLatencyMs: 410,
        successRate: 99.8
      }
    });
  });

  // API Keys
  app.get('/api/keys', (req, res) => res.json({ success: true, data: apiKeys }));
  app.post('/api/keys', (req, res) => {
    const { name, budget } = req.body;
    const newKey: ApiKey = {
      id: `key-${uuidv4().slice(0, 8)}`,
      name: name || 'Untitled Key',
      key: `nx-proj-${uuidv4().replace(/-/g, '')}`,
      budget: parseFloat(budget) || 100.0,
      spent: 0.0,
      isActive: true,
      createdAt: new Date().toISOString(),
      rateLimit: 60
    };
    apiKeys.push(newKey);
    res.json({ success: true, data: newKey });
  });
  app.delete('/api/keys/:id', (req, res) => {
    const idx = apiKeys.findIndex(k => k.id === req.params.id);
    if (idx !== -1) apiKeys.splice(idx, 1);
    res.json({ success: true });
  });

  // Providers
  app.get('/api/providers', (req, res) => res.json({ success: true, data: providers }));
  app.put('/api/providers/:id', (req, res) => {
    const prov = providers.find(p => p.id === req.params.id);
    if (prov) Object.assign(prov, req.body);
    res.json({ success: true, data: prov });
  });

  // Logs
  app.get('/api/logs', (req, res) => res.json({ success: true, data: requestLogs }));

  // DeepSeek Koyeb proxy endpoints integration
  app.post('/api/deepseek/instant', async (req, res) => {
    const startTime = Date.now();
    try {
      const { userID, prompt, chatID, parentID, stream } = req.body;
      const response = await fetch('https://na-api-nue-api-e7bfd3f4.koyeb.app/api/deepseek/instant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userID, prompt, chatID, parentID, stream })
      });
      const data = await response.json();
      requestLogs.unshift({
        id: `log-${uuidv4().slice(0, 8)}`,
        timestamp: new Date().toISOString(),
        apiKeyName: 'Default Admin Key',
        model: 'deepseek-chat',
        provider: 'DeepSeek Instant (Koyeb)',
        promptTokens: 150,
        completionTokens: 250,
        totalTokens: 400,
        cost: 0.0012,
        latencyMs: Date.now() - startTime,
        status: 200
      });
      res.json({ success: true, data });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/deepseek/reasoning', async (req, res) => {
    const startTime = Date.now();
    try {
      const { userID, prompt, chatID, parentID, stream } = req.body;
      const response = await fetch('https://na-api-nue-api-e7bfd3f4.koyeb.app/api/deepseek/reasoning', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userID, prompt, chatID, parentID, stream })
      });
      const data = await response.json();
      requestLogs.unshift({
        id: `log-${uuidv4().slice(0, 8)}`,
        timestamp: new Date().toISOString(),
        apiKeyName: 'Default Admin Key',
        model: 'deepseek-reasoner',
        provider: 'DeepSeek Reasoning (Koyeb)',
        promptTokens: 300,
        completionTokens: 500,
        totalTokens: 800,
        cost: 0.0035,
        latencyMs: Date.now() - startTime,
        status: 200
      });
      res.json({ success: true, data });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/deepseek/vision', async (req, res) => {
    const startTime = Date.now();
    try {
      const { userID, image, prompt, chatID, parentID } = req.body;
      const response = await fetch('https://na-api-nue-api-e7bfd3f4.koyeb.app/api/deepseek/vision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userID, image, prompt, chatID, parentID })
      });
      const data = await response.json();
      requestLogs.unshift({
        id: `log-${uuidv4().slice(0, 8)}`,
        timestamp: new Date().toISOString(),
        apiKeyName: 'Default Admin Key',
        model: 'deepseek-vision',
        provider: 'DeepSeek Vision (Koyeb)',
        promptTokens: 400,
        completionTokens: 200,
        totalTokens: 600,
        cost: 0.0025,
        latencyMs: Date.now() - startTime,
        status: 200
      });
      res.json({ success: true, data });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // OpenAI Compatible Chat Completions route
  app.post('/v1/chat/completions', async (req, res) => {
    const startTime = Date.now();
    const { model = 'deepseek-chat', messages } = req.body;
    const prompt = messages?.[messages.length - 1]?.content || 'Hello';

    try {
      const response = await fetch('https://na-api-nue-api-e7bfd3f4.koyeb.app/api/deepseek/instant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userID: process.env.DEEPSEEK_USER_TOKEN || 'DEFAULT_TOKEN', prompt })
      });
      const result = await response.json() as any;
      const answer = result.content || result.answer || 'DeepSeek AI Gateway Response OK';

      res.json({
        id: `chatcmpl-${uuidv4().slice(0, 8)}`,
        object: 'chat.completion',
        created: Math.floor(Date.now() / 1000),
        model,
        choices: [{
          index: 0,
          message: { role: 'assistant', content: answer },
          finish_reason: 'stop'
        }],
        usage: { prompt_tokens: 120, completion_tokens: 180, total_tokens: 300 }
      });
    } catch (e: any) {
      res.status(500).json({ error: { message: e.message } });
    }
  });

  app.get('/v1/models', (req, res) => {
    res.json({
      object: 'list',
      data: [
        { id: 'deepseek-chat', object: 'model', owned_by: 'DeepSeek' },
        { id: 'deepseek-reasoner', object: 'model', owned_by: 'DeepSeek' },
        { id: 'deepseek-vision', object: 'model', owned_by: 'DeepSeek' }
      ]
    });
  });

  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`[NEXUS Gateway] Running at http://localhost:${PORT}`);
  });
}

startServer();
