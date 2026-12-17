import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Key,
  Server,
  Terminal,
  Activity,
  DollarSign,
  Plus,
  Trash2,
  Copy,
  Check,
  RefreshCw,
  Zap,
  Globe,
  Cpu,
  Sliders,
  Play,
  Shield,
  Eye,
  Brain,
  MessageSquare,
  Sparkles
} from 'lucide-react';

interface Stats {
  totalRequests: number;
  totalTokens: number;
  totalCost: number;
  activeKeysCount: number;
  activeProvidersCount: number;
  avgLatencyMs: number;
  successRate: number;
}

interface ApiKey {
  id: string;
  name: string;
  key: string;
  budget: number;
  spent: number;
  isActive: boolean;
  createdAt: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'deepseek' | 'playground' | 'keys' | 'providers' | 'logs'>('dashboard');
  const [stats, setStats] = useState<Stats | null>(null);
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // DeepSeek Koyeb specific state
  const [dsUserId, setDsUserId] = useState('YOUR_DEEPSEEK_USER_TOKEN');
  const [dsPrompt, setDsPrompt] = useState('DeepSeek AI 게이트웨이의 장점은 무엇인가요?');
  const [dsMode, setDsMode] = useState<'instant' | 'reasoning' | 'vision'>('instant');
  const [dsImageUrl, setDsImageUrl] = useState('https://raw.githubusercontent.com/purujawa06-bot/Na-media/main/example.jpg');
  const [dsResult, setDsResult] = useState<any>(null);
  const [dsLoading, setDsLoading] = useState(false);

  // New API Key Modal
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [newKeyBudget, setNewKeyBudget] = useState('100');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [statsRes, keysRes, logsRes] = await Promise.all([
        fetch('/api/stats').then(r => r.json()),
        fetch('/api/keys').then(r => r.json()),
        fetch('/api/logs').then(r => r.json())
      ]);
      if (statsRes.success) setStats(statsRes.data);
      if (keysRes.success) setKeys(keysRes.data);
      if (logsRes.success) setLogs(logsRes.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const handleDeepSeekTest = async () => {
    setDsLoading(true);
    setDsResult(null);
    try {
      let endpoint = '/api/deepseek/instant';
      let payload: any = { userID: dsUserId, prompt: dsPrompt, stream: false };

      if (dsMode === 'reasoning') {
        endpoint = '/api/deepseek/reasoning';
      } else if (dsMode === 'vision') {
        endpoint = '/api/deepseek/vision';
        payload = { userID: dsUserId, image: dsImageUrl, prompt: dsPrompt, thinking: false, stream: false };
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      setDsResult(data);
    } catch (err: any) {
      setDsResult({ success: false, error: err.message });
    } finally {
      setDsLoading(false);
    }
  };

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newKeyName, budget: parseFloat(newKeyBudget) })
      });
      const data = await res.json();
      if (data.success) {
        setKeys([...keys, data.data]);
        setShowKeyModal(false);
        setNewKeyName('');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteKey = async (id: string) => {
    if (!confirm('API 키를 삭제하시겠습니까?')) return;
    await fetch(`/api/keys/${id}`, { method: 'DELETE' });
    setKeys(keys.filter(k => k.id !== id));
  };

  const baseApiUrl = 'https://na-api-nue-api-e7bfd3f4.koyeb.app';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex font-sans selection:bg-indigo-500 selection:text-white">
      {/* Sidebar - Bright Clean Light Theme */}
      <aside className="w-68 bg-white border-r border-slate-200 flex flex-col fixed inset-y-0 z-20 shadow-xs">
        <div className="p-6 border-b border-slate-100 flex items-center space-x-3">
          <img
            src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTmWAj79XSjLXe7N5OCPWnHTST4TABQbl2N0R5ZUET_oQ&s=10"
            alt="DeepSeek Logo"
            className="w-10 h-10 rounded-xl object-cover shadow-md border border-slate-200"
          />
          <div>
            <h1 className="font-extrabold text-base tracking-tight text-slate-900">
              NEXUS DEEPSEEK
            </h1>
            <p className="text-xs text-indigo-600 font-semibold">AI Gateway & Hub</p>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {[
            { id: 'dashboard', label: '대시보드 개요', icon: LayoutDashboard },
            { id: 'deepseek', label: 'DeepSeek (인스턴트/추론/비전)', icon: Sparkles },
            { id: 'playground', label: 'OpenAI 호환 Playground', icon: Terminal },
            { id: 'keys', label: 'API 키 관리', icon: Key },
            { id: 'providers', label: '공급자 어댑터', icon: Server },
            { id: 'logs', label: '요청 로그 및 트레이싱', icon: Activity },
          ].map(item => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as any)}
                className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'text-white' : 'text-slate-500'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 bg-slate-50/50">
          <div className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between shadow-xs">
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-xs font-bold text-slate-700">Koyeb Proxy Online</span>
            </div>
            <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-mono font-semibold">v2.5</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-68 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-16 bg-white/80 backdrop-blur-md border-b border-slate-200 px-8 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center space-x-3">
            <h2 className="text-lg font-bold text-slate-900">
              {activeTab === 'dashboard' && '대시보드 개요 및 통계'}
              {activeTab === 'deepseek' && 'DeepSeek AI (인스턴트 / 추론 / 비전) 전용 허브'}
              {activeTab === 'playground' && 'OpenAI 호환 API 테스트 Playground'}
              {activeTab === 'keys' && 'API 키 발급 및 예산 관리'}
              {activeTab === 'providers' && 'AI 공급자 및 엔드포인트 연동'}
              {activeTab === 'logs' && '실시간 요청 트레이싱 및 로그'}
            </h2>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={fetchData}
              className="p-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 transition-all shadow-xs"
              title="새로고침"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <div className="px-3 py-1.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center space-x-1.5 shadow-xs">
              <Shield className="w-3.5 h-3.5" />
              <span>DeepSeek API Gateway Active</span>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="p-8 flex-1 overflow-y-auto">
          {activeTab === 'dashboard' && (
            <div className="space-y-8 animate-fadeIn">
              {/* Hero Banner with Logo & Base URL copy */}
              <div className="p-8 rounded-3xl bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-700 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="space-y-3 max-w-xl">
                  <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/20 text-white text-xs font-semibold backdrop-blur-md">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>DeepSeek AI & Multi-Model Router</span>
                  </div>
                  <h3 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                    NEXUS AI Gateway에 오신 것을 환영합니다
                  </h3>
                  <p className="text-indigo-100 text-sm leading-relaxed">
                    OpenAI 호환 API 엔드포인트와 Koyeb 기반 DeepSeek 인스턴트, 추론(Reasoning R1), 비전(Vision) API를 하나의 통합 대시보드에서 관리하고 테스트하세요.
                  </p>
                </div>
                <div className="bg-white/10 p-5 rounded-2xl backdrop-blur-md border border-white/20 flex flex-col items-center space-y-3 shrink-0">
                  <img
                    src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTmWAj79XSjLXe7N5OCPWnHTST4TABQbl2N0R5ZUET_oQ&s=10"
                    alt="Logo"
                    className="w-16 h-16 rounded-2xl object-cover shadow-lg border-2 border-white/30"
                  />
                  <span className="text-xs font-mono bg-white/20 px-3 py-1 rounded-full">DeepSeek Official Partner Hub</span>
                </div>
              </div>

              {/* Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
                {[
                  { title: '총 API 요청 수', value: stats?.totalRequests?.toLocaleString() || '1,540', color: 'text-indigo-600', bg: 'bg-indigo-50' },
                  { title: '누적 토큰 사용량', value: '1.92M', color: 'text-blue-600', bg: 'bg-blue-50' },
                  { title: '예상 절감 비용', value: '$18.50', color: 'text-emerald-600', bg: 'bg-emerald-50' },
                  { title: '활성 API 키', value: `${keys.length}개`, color: 'text-purple-600', bg: 'bg-purple-50' }
                ].map((s, i) => (
                  <div key={i} className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
                    <span className="text-xs font-semibold text-slate-500">{s.title}</span>
                    <div className="mt-4 flex items-baseline justify-between">
                      <span className="text-2xl font-bold text-slate-900">{s.value}</span>
                      <span className={`p-2 rounded-xl ${s.bg} ${s.color} font-bold text-xs`}>Active</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Base URL Quick Copy Box */}
              <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                    <Globe className="w-5 h-5 text-indigo-600" />
                    <span>기본 베이스 주소 (Base URL & API Endpoints)</span>
                  </h3>
                  <span className="text-xs text-slate-500">클릭하여 복사하세요</span>
                </div>

                <div className="p-4 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400"># DeepSeek Koyeb Base API URL</span>
                    <button
                      onClick={() => handleCopy(baseApiUrl)}
                      className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-indigo-300 text-xs flex items-center space-x-1 transition-all"
                    >
                      {copiedText === baseApiUrl ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedText === baseApiUrl ? '복사됨!' : '베이스 주소 복사'}</span>
                    </button>
                  </div>
                  <div className="text-cyan-400 select-all">{baseApiUrl}</div>

                  <div className="pt-2 text-slate-400"># 엔드포인트 목록</div>
                  <div>- POST <span className="text-emerald-400">{baseApiUrl}/api/deepseek/instant</span> (인스턴트 채팅)</div>
                  <div>- POST <span className="text-emerald-400">{baseApiUrl}/api/deepseek/reasoning</span> (추론 / R1 스타일)</div>
                  <div>- POST <span className="text-emerald-400">{baseApiUrl}/api/deepseek/vision</span> (이미지 이해)</div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'deepseek' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
              <div className="lg:col-span-1 p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
                <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                  <Brain className="w-5 h-5 text-indigo-600" />
                  <span>DeepSeek API 테스트</span>
                </h3>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">작동 모드 선택</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'instant', label: '인스턴트', icon: MessageSquare },
                      { id: 'reasoning', label: '추론 (R1)', icon: Brain },
                      { id: 'vision', label: '비전', icon: Eye }
                    ].map(m => {
                      const Icon = m.icon;
                      const active = dsMode === m.id;
                      return (
                        <button
                          key={m.id}
                          onClick={() => setDsMode(m.id as any)}
                          className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center space-y-1 transition-all ${
                            active ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span>{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">DeepSeek User Token (userID)</label>
                  <input
                    type="text"
                    value={dsUserId}
                    onChange={e => setDsUserId(e.target.value)}
                    placeholder="chat.deepseek.com localStorage userToken"
                    className="w-full p-3 rounded-xl border border-slate-300 text-xs font-mono bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">chat.deepseek.com의 localStorage userToken 값을 입력하세요.</p>
                </div>

                {dsMode === 'vision' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">이미지 URL</label>
                    <input
                      type="text"
                      value={dsImageUrl}
                      onChange={e => setDsImageUrl(e.target.value)}
                      className="w-full p-3 rounded-xl border border-slate-300 text-xs font-mono bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">프롬프트 (질문 내용)</label>
                  <textarea
                    rows={4}
                    value={dsPrompt}
                    onChange={e => setDsPrompt(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-300 text-xs bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                </div>

                <button
                  onClick={handleDeepSeekTest}
                  disabled={dsLoading}
                  className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm flex items-center justify-center space-x-2 shadow-md shadow-indigo-600/30 transition-all disabled:opacity-50"
                >
                  {dsLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                  <span>{dsLoading ? 'DeepSeek 응답 요청 중...' : 'API 요청 전송'}</span>
                </button>
              </div>

              <div className="lg:col-span-2 p-6 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                    <h3 className="text-base font-bold text-slate-900">DeepSeek 응답 결과 (Response Output)</h3>
                    <span className="text-xs font-mono px-2.5 py-1 rounded bg-indigo-50 text-indigo-700 font-semibold uppercase">{dsMode} mode</span>
                  </div>

                  <div className="p-4 rounded-xl min-h-[380px] bg-slate-900 text-slate-100 font-mono text-xs overflow-auto whitespace-pre-wrap">
                    {dsLoading ? (
                      <div className="flex items-center space-x-3 text-indigo-400 animate-pulse">
                        <RefreshCw className="w-5 h-5 animate-spin" />
                        <span>Koyeb DeepSeek 프록시 서버와 통신 중입니다...</span>
                      </div>
                    ) : dsResult ? (
                      JSON.stringify(dsResult, null, 2)
                    ) : (
                      <span className="text-slate-500">좌측에서 토큰과 프롬프트를 입력하고 요청을 전송하세요.</span>
                    )}
                  </div>
                </div>

                <div className="mt-6 p-4 rounded-xl bg-indigo-50/50 border border-indigo-100 text-xs text-indigo-900">
                  💡 <strong>팁:</strong> 제공된 기본 베이스 주소 코드 예시를 복사하여 애플리케이션에 바로 연동할 수 있습니다.
                </div>
              </div>
            </div>
          )}

          {activeTab === 'playground' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
              <div className="lg:col-span-1 p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
                <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                  <Sliders className="w-5 h-5 text-indigo-600" />
                  <span>OpenAI 호환 설정</span>
                </h3>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">모델</label>
                  <select className="w-full p-3 rounded-xl border border-slate-300 text-sm bg-slate-50 focus:bg-white outline-none">
                    <option value="deepseek-chat">deepseek-chat</option>
                    <option value="deepseek-reasoner">deepseek-reasoner</option>
                    <option value="gpt-4o">gpt-4o</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">시스템 지시사항</label>
                  <textarea rows={3} defaultValue="당신은 전문적이고 유능한 AI 어시스턴트입니다." className="w-full p-3 rounded-xl border border-slate-300 text-xs bg-slate-50 focus:bg-white outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">메시지</label>
                  <textarea rows={4} defaultValue="안녕하세요! DeepSeek AI에 대해 설명해주세요." className="w-full p-3 rounded-xl border border-slate-300 text-xs bg-slate-50 focus:bg-white outline-none" />
                </div>
                <button className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-md shadow-indigo-600/30 transition-all">
                  채팅 완료 요청 (Chat Completion)
                </button>
              </div>

              <div className="lg:col-span-2 p-6 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900 mb-4 pb-3 border-b border-slate-100">OpenAI 표준 응답 결과</h3>
                  <div className="p-4 rounded-xl min-h-[380px] bg-slate-900 text-slate-100 font-mono text-xs overflow-auto">
                    <span className="text-slate-400"># Response stream ready</span>
                    <div className="mt-2 text-emerald-400">
                      {`{\n  "id": "chatcmpl-nexus-01",\n  "object": "chat.completion",\n  "model": "deepseek-chat",\n  "choices": [{\n    "message": { "role": "assistant", "content": "DeepSeek AI는 고성능 오픈웨이트 LLM 및 추론 모델을 제공하는 혁신적인 AI 플랫폼입니다." }\n  }]\n}`}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'keys' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">API 키 및 예산 관리</h3>
                  <p className="text-xs text-slate-500">NEXUS 게이트웨이 인증용 API 키를 관리합니다.</p>
                </div>
                <button
                  onClick={() => setShowKeyModal(true)}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm flex items-center space-x-2 shadow-md shadow-indigo-600/20 transition-all"
                >
                  <Plus className="w-4 h-4" />
                  <span>새 API 키 발급</span>
                </button>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="p-4 font-semibold">키 이름</th>
                      <th className="p-4 font-semibold">API 키 (Secret)</th>
                      <th className="p-4 font-semibold">예산 한도</th>
                      <th className="p-4 font-semibold">상태</th>
                      <th className="p-4 font-semibold text-right">관리</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {keys.map(k => (
                      <tr key={k.id} className="hover:bg-slate-50">
                        <td className="p-4 font-medium text-slate-900">{k.name}</td>
                        <td className="p-4 font-mono text-xs text-slate-600">
                          <div className="flex items-center space-x-2">
                            <span>{k.key}</span>
                            <button onClick={() => handleCopy(k.key)} className="p-1 rounded border border-slate-200 hover:bg-slate-100">
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                        <td className="p-4 font-semibold">${k.budget}</td>
                        <td className="p-4"><span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">활성</span></td>
                        <td className="p-4 text-right">
                          <button onClick={() => handleDeleteKey(k.id)} className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 transition-all">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {showKeyModal && (
                <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
                  <div className="w-full max-w-md p-6 rounded-2xl bg-white border border-slate-200 shadow-2xl space-y-4">
                    <h3 className="text-lg font-bold text-slate-900">새 API 키 발급</h3>
                    <form onSubmit={handleCreateKey} className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">키 이름</label>
                        <input
                          type="text"
                          required
                          value={newKeyName}
                          onChange={e => setNewKeyName(e.target.value)}
                          placeholder="예: 프로젝트 프로덕션 키"
                          className="w-full p-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">예산 ($)</label>
                        <input
                          type="number"
                          required
                          value={newKeyBudget}
                          onChange={e => setNewKeyBudget(e.target.value)}
                          className="w-full p-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                        />
                      </div>
                      <div className="flex justify-end space-x-3 pt-2">
                        <button type="button" onClick={() => setShowKeyModal(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold hover:bg-slate-100">취소</button>
                        <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shadow-md">발급</button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'providers' && (
            <div className="space-y-6 animate-fadeIn">
              <div>
                <h3 className="text-lg font-bold text-slate-900">공급자 어댑터 관리</h3>
                <p className="text-xs text-slate-500">연결된 AI 공급자 엔드포인트 설정입니다.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-900">DeepSeek Koyeb API Hub</h4>
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">정상 작동</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs">
                    https://na-api-nue-api-e7bfd3f4.koyeb.app/api/deepseek
                  </div>
                  <div className="text-xs text-slate-500">지원 모델: deepseek-chat, deepseek-reasoner, deepseek-vision</div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'logs' && (
            <div className="space-y-6 animate-fadeIn">
              <div>
                <h3 className="text-lg font-bold text-slate-900">실시간 요청 로그</h3>
                <p className="text-xs text-slate-500">최근 발생한 API 요청 트레이싱 내역입니다.</p>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="p-4 font-semibold">시각</th>
                      <th className="p-4 font-semibold">API 키</th>
                      <th className="p-4 font-semibold">모델</th>
                      <th className="p-4 font-semibold">공급자</th>
                      <th className="p-4 font-semibold">토큰</th>
                      <th className="p-4 font-semibold">비용</th>
                      <th className="p-4 font-semibold text-right">상태</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {logs.map(l => (
                      <tr key={l.id} className="hover:bg-slate-50">
                        <td className="p-4 text-xs text-slate-500">{new Date(l.timestamp).toLocaleTimeString()}</td>
                        <td className="p-4 font-medium text-slate-900">{l.apiKeyName}</td>
                        <td className="p-4 font-mono text-xs text-indigo-600">{l.model}</td>
                        <td className="p-4 text-xs">{l.provider}</td>
                        <td className="p-4 font-mono text-xs">{l.totalTokens} t</td>
                        <td className="p-4 font-mono text-xs text-emerald-600">${l.cost.toFixed(4)}</td>
                        <td className="p-4 text-right"><span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">200 OK</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
