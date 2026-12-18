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

  async function parseUpstreamResponse(response: Response) {
    const rawText = await response.text();
    try {
      return JSON.parse(rawText);
    } catch {
      // Handle SSE lines like: data: {...}
      const lines = rawText
        .split('\n')
        .map(line => line.trim())
        .filter(line => line.startsWith('data:'))
        .map(line => line.replace(/^data:\s*/, ''));
      if (lines.length > 0) {
        const parsedEvents = lines
          .filter(l => l !== '[DONE]')
          .map(l => {
            try {
              return JSON.parse(l);
            } catch {
              return l;
            }
          });
        return { raw: rawText, events: parsedEvents };
      }
      return { raw: rawText };
    }
  }

  // DeepSeek Koyeb proxy endpoints integration
  app.post('/api/deepseek/instant', async (req, res) => {
    const startTime = Date.now();
    try {
      const { userID, prompt, chatID, parentID, stream } = req.body;
      if (!userID || userID === 'YOUR_DEEPSEEK_USER_TOKEN') {
        return res.status(400).json({
          success: false,
          error: 'DeepSeek User Token이 등록되지 않았습니다. 좌측 [설정] 탭에서 토큰을 먼저 저장해주세요.'
        });
      }

      const response = await fetch('https://na-api-nue-api-e7bfd3f4.koyeb.app/api/deepseek/instant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userID, prompt, chatID, parentID, stream: Boolean(stream) })
      });
      const data = await parseUpstreamResponse(response);
      const latencyMs = Date.now() - startTime;

      requestLogs.unshift({
        id: `log-${uuidv4().slice(0, 8)}`,
        timestamp: new Date().toISOString(),
        apiKeyName: 'Default Admin Key',
        model: 'deepseek-chat',
        provider: 'DeepSeek Instant (Koyeb)',
        promptTokens: Math.max(10, Math.ceil((prompt?.length || 0) / 3)),
        completionTokens: response.ok ? 250 : 0,
        totalTokens: Math.max(10, Math.ceil((prompt?.length || 0) / 3)) + (response.ok ? 250 : 0),
        cost: response.ok ? 0.0012 : 0,
        latencyMs,
        status: response.status,
        error: response.ok ? undefined : JSON.stringify(data)
      });

      res.status(response.ok ? 200 : response.status).json({
        success: response.ok,
        status: response.status,
        data
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/deepseek/reasoning', async (req, res) => {
    const startTime = Date.now();
    try {
      const { userID, prompt, chatID, parentID, stream } = req.body;
      if (!userID || userID === 'YOUR_DEEPSEEK_USER_TOKEN') {
        return res.status(400).json({
          success: false,
          error: 'DeepSeek User Token이 등록되지 않았습니다. 좌측 [설정] 탭에서 토큰을 먼저 저장해주세요.'
        });
      }

      const response = await fetch('https://na-api-nue-api-e7bfd3f4.koyeb.app/api/deepseek/reasoning', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userID, prompt, chatID, parentID, stream: Boolean(stream) })
      });
      const data = await parseUpstreamResponse(response);
      const latencyMs = Date.now() - startTime;

      requestLogs.unshift({
        id: `log-${uuidv4().slice(0, 8)}`,
        timestamp: new Date().toISOString(),
        apiKeyName: 'Default Admin Key',
        model: 'deepseek-reasoner',
        provider: 'DeepSeek Reasoning (Koyeb)',
        promptTokens: Math.max(10, Math.ceil((prompt?.length || 0) / 3)),
        completionTokens: response.ok ? 500 : 0,
        totalTokens: Math.max(10, Math.ceil((prompt?.length || 0) / 3)) + (response.ok ? 500 : 0),
        cost: response.ok ? 0.0035 : 0,
        latencyMs,
        status: response.status,
        error: response.ok ? undefined : JSON.stringify(data)
      });

      res.status(response.ok ? 200 : response.status).json({
        success: response.ok,
        status: response.status,
        data
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/deepseek/vision', async (req, res) => {
    const startTime = Date.now();
    try {
      const { userID, image, prompt, chatID, parentID } = req.body;
      if (!userID || userID === 'YOUR_DEEPSEEK_USER_TOKEN') {
        return res.status(400).json({
          success: false,
          error: 'DeepSeek User Token이 등록되지 않았습니다. 좌측 [설정] 탭에서 토큰을 먼저 저장해주세요.'
        });
      }

      const response = await fetch('https://na-api-nue-api-e7bfd3f4.koyeb.app/api/deepseek/vision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userID, image, prompt, chatID, parentID })
      });
      const data = await parseUpstreamResponse(response);
      const latencyMs = Date.now() - startTime;

      requestLogs.unshift({
        id: `log-${uuidv4().slice(0, 8)}`,
        timestamp: new Date().toISOString(),
        apiKeyName: 'Default Admin Key',
        model: 'deepseek-vision',
        provider: 'DeepSeek Vision (Koyeb)',
        promptTokens: Math.max(10, Math.ceil((prompt?.length || 0) / 3)),
        completionTokens: response.ok ? 200 : 0,
        totalTokens: Math.max(10, Math.ceil((prompt?.length || 0) / 3)) + (response.ok ? 200 : 0),
        cost: response.ok ? 0.0025 : 0,
        latencyMs,
        status: response.status,
        error: response.ok ? undefined : JSON.stringify(data)
      });

      res.status(response.ok ? 200 : response.status).json({
        success: response.ok,
        status: response.status,
        data
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // OpenAI Compatible Chat Completions route
  app.post('/v1/chat/completions', async (req, res) => {
    const startTime = Date.now();
    const { model = 'deepseek-chat', messages = [] } = req.body;
    const authHeader = req.headers.authorization;
    const apiKeyStr = authHeader?.replace('Bearer ', '').trim();
    const matchedKey = apiKeys.find(k => k.key === apiKeyStr);
    const apiKeyName = matchedKey ? matchedKey.name : 'Default Admin Key';

    const lastUserMsg = [...messages].reverse().find((m: any) => m.role === 'user')?.content || 'Hello';
    const systemMsg = messages.find((m: any) => m.role === 'system')?.content;
    const combinedPrompt = systemMsg ? `[System: ${systemMsg}]\n\n${lastUserMsg}` : lastUserMsg;

    try {
      if (model.startsWith('gpt-')) {
        const openAiProv = providers.find(p => p.id === 'prov-openai');
        const openAiKey = openAiProv?.apiKey || process.env.OPENAI_API_KEY;
        if (!openAiKey) {
          return res.status(400).json({
            error: {
              message: 'OpenAI API 키가 설정되지 않았습니다. 환경 변수(OPENAI_API_KEY)를 설정하거나 DeepSeek 모델을 선택하세요.',
              type: 'missing_api_key'
            }
          });
        }
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${openAiKey}`
          },
          body: JSON.stringify({ model, messages })
        });
        const data = await parseUpstreamResponse(response) as any;
        const latencyMs = Date.now() - startTime;
        const usage = data.usage || { prompt_tokens: 100, completion_tokens: 150, total_tokens: 250 };
        requestLogs.unshift({
          id: `log-${uuidv4().slice(0, 8)}`,
          timestamp: new Date().toISOString(),
          apiKeyName,
          model,
          provider: 'OpenAI Cloud',
          promptTokens: usage.prompt_tokens,
          completionTokens: usage.completion_tokens,
          totalTokens: usage.total_tokens,
          cost: response.ok ? 0.004 : 0,
          latencyMs,
          status: response.status,
          error: response.ok ? undefined : JSON.stringify(data)
        });
        return res.status(response.status).json(data);
      }

      // DeepSeek routing via Koyeb
      const headerToken = (req.headers['x-deepseek-user-token'] as string | undefined)?.trim();
      const dsToken = (headerToken && headerToken !== 'YOUR_DEEPSEEK_USER_TOKEN' ? headerToken : '') || process.env.DEEPSEEK_USER_TOKEN || '';

      if (!dsToken) {
        return res.status(400).json({
          error: {
            message: 'DeepSeek User Token이 설정되지 않았습니다. 좌측 [설정] 탭에서 토큰을 저장한 뒤 다시 시도하세요.',
            type: 'missing_token'
          }
        });
      }

      const targetPath = model === 'deepseek-reasoner' ? 'reasoning' : 'instant';
      const response = await fetch(`https://na-api-nue-api-e7bfd3f4.koyeb.app/api/deepseek/${targetPath}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userID: dsToken, prompt: combinedPrompt, stream: false })
      });
      const result = await parseUpstreamResponse(response) as any;
      const latencyMs = Date.now() - startTime;

      if (!response.ok || result?.error || result?.events?.some((e: any) => e?.type === 'error')) {
        const errDetail = result?.error || result?.events?.find((e: any) => e?.type === 'error')?.error || JSON.stringify(result);
        requestLogs.unshift({
          id: `log-${uuidv4().slice(0, 8)}`,
          timestamp: new Date().toISOString(),
          apiKeyName,
          model,
          provider: `DeepSeek ${targetPath} (Koyeb)`,
          promptTokens: 0,
          completionTokens: 0,
          totalTokens: 0,
          cost: 0,
          latencyMs,
          status: response.ok ? 502 : response.status,
          error: String(errDetail)
        });
        return res.status(response.ok ? 502 : response.status).json({
          error: {
            message: String(errDetail),
            type: 'upstream_error',
            raw: result
          }
        });
      }

      const answer = result.content || result.answer || result.response || JSON.stringify(result);
      const reasoning = result.reasoning;
      const promptTokens = Math.max(10, Math.ceil(combinedPrompt.length / 3));
      const completionTokens = Math.max(10, Math.ceil(String(answer).length / 3));
      const totalTokens = promptTokens + completionTokens;
      const cost = parseFloat((totalTokens * 0.000002).toFixed(6));

      requestLogs.unshift({
        id: `log-${uuidv4().slice(0, 8)}`,
        timestamp: new Date().toISOString(),
        apiKeyName,
        model,
        provider: `DeepSeek ${targetPath} (Koyeb)`,
        promptTokens,
        completionTokens,
        totalTokens,
        cost,
        latencyMs,
        status: 200
      });

      res.json({
        id: `chatcmpl-${uuidv4().slice(0, 8)}`,
        object: 'chat.completion',
        created: Math.floor(Date.now() / 1000),
        model,
        choices: [{
          index: 0,
          message: {
            role: 'assistant',
            content: answer,
            ...(reasoning ? { reasoning_content: reasoning } : {})
          },
          finish_reason: 'stop'
        }],
        usage: { prompt_tokens: promptTokens, completion_tokens: completionTokens, total_tokens: totalTokens },
        nexus_meta: { latencyMs, cost }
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
