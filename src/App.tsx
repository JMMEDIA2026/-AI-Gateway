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
  Sparkles,
  Settings as SettingsIcon,
  Save,
  CheckCircle2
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
  const [activeTab, setActiveTab] = useState<'dashboard' | 'deepseek' | 'playground' | 'keys' | 'providers' | 'logs' | 'settings'>('dashboard');
  const [stats, setStats] = useState<Stats | null>(null);
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Persistent settings stored in localStorage so it only needs to be entered once
  const [dsUserId, setDsUserId] = useState(() => {
    return localStorage.getItem('nexus_ds_user_id') || 'YOUR_DEEPSEEK_USER_TOKEN';
  });
  const [savedTokenSuccess, setSavedTokenSuccess] = useState(false);

  // DeepSeek Koyeb specific state
  const [dsPrompt, setDsPrompt] = useState('NEXUS AI Studio와 DeepSeek의 강력한 시너지에 대해 설명해줘.');
  const [dsMode, setDsMode] = useState<'instant' | 'reasoning' | 'vision'>('instant');
  const [dsImageUrl, setDsImageUrl] = useState('https://raw.githubusercontent.com/purujawa06-bot/Na-media/main/example.jpg');
  const [dsResult, setDsResult] = useState<any>(null);
  const [dsLoading, setDsLoading] = useState(false);

  // OpenAI Playground specific state
  const [pgModel, setPgModel] = useState('deepseek-chat');
  const [pgSystemPrompt, setPgSystemPrompt] = useState('당신은 창의적이고 유능한 AI 어시스턴트입니다.');
  const [pgMessage, setPgMessage] = useState('NEXUS AI Studio의 주요 특징을 알려주세요.');
  const [pgResult, setPgResult] = useState<any>(null);
  const [pgLoading, setPgLoading] = useState(false);
  const [pgLatency, setPgLatency] = useState<number | null>(null);

  // New API Key Modal
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [newKeyBudget, setNewKeyBudget] = useState('150');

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

  const handleSaveToken = (tokenToSave?: string) => {
    const val = tokenToSave !== undefined ? tokenToSave : dsUserId;
    localStorage.setItem('nexus_ds_user_id', val);
    setSavedTokenSuccess(true);
    setTimeout(() => setSavedTokenSuccess(false), 3000);
  };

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
      fetchData();
    } catch (err: any) {
      setDsResult({ success: false, error: err.message });
    } finally {
      setDsLoading(false);
    }
  };

  const handlePlaygroundTest = async () => {
    setPgLoading(true);
    setPgResult(null);
    setPgLatency(null);
    const startTime = Date.now();
    try {
      const activeKey = keys[0]?.key || 'nx-proj-admin123456789abcdef';
      const res = await fetch('/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${activeKey}`,
          'x-deepseek-user-token': dsUserId
        },
        body: JSON.stringify({
          model: pgModel,
          messages: [
            ...(pgSystemPrompt.trim() ? [{ role: 'system', content: pgSystemPrompt }] : []),
            { role: 'user', content: pgMessage }
          ]
        })
      });
      const data = await res.json();
      setPgLatency(Date.now() - startTime);
      setPgResult(data);
      fetchData();
    } catch (err: any) {
      setPgResult({ error: { message: err.message } });
    } finally {
      setPgLoading(false);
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
    <div className="min-h-screen bg-gradient-to-br from-indigo-50/50 via-purple-50/30 to-pink-50/40 text-slate-800 flex font-sans selection:bg-pink-500 selection:text-white">
      {/* Sidebar - Bright Clean Light Theme with Logo Accent */}
      <aside className="w-72 bg-white/90 backdrop-blur-xl border-r border-indigo-100 flex flex-col fixed inset-y-0 z-20 shadow-sm">
        <div className="p-6 border-b border-indigo-50 flex items-center space-x-3.5">
          <div className="relative">
            <div className="absolute -inset-1 bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-400 rounded-2xl blur-xs opacity-75 animate-pulse"></div>
            <img
              src="/public/assets/aistudio/images__4__426a5531.jpg"
              alt="Logo"
              className="relative w-11 h-11 rounded-xl object-cover shadow-md border-2 border-white"
            />
          </div>
          <div>
            <h1 className="font-black text-base tracking-tight bg-gradient-to-r from-pink-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
              NEXUS AI STUDIO
            </h1>
            <p className="text-[11px] font-bold text-pink-500 tracking-wider uppercase">Creative AI Hub</p>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          {[
            { id: 'dashboard', label: '대시보드 개요', icon: LayoutDashboard },
            { id: 'deepseek', label: 'DeepSeek (인스턴트/추론)', icon: Sparkles },
            { id: 'playground', label: 'OpenAI 호환 Playground', icon: Terminal },
            { id: 'keys', label: 'API 키 관리', icon: Key },
            { id: 'providers', label: '공급자 어댑터', icon: Server },
            { id: 'logs', label: '요청 로그 및 트레이싱', icon: Activity },
            { id: 'settings', label: '설정 (Token & Config)', icon: SettingsIcon },
          ].map(item => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as any)}
                className={`w-full flex items-center space-x-3 px-3.5 py-3 rounded-2xl text-sm font-semibold transition-all group ${
                  active
                    ? 'bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-500/25 scale-[1.02]'
                    : 'text-slate-600 hover:bg-indigo-50/80 hover:text-indigo-900'
                }`}
              >
                <div className={`p-2 rounded-xl transition-all ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500 group-hover:bg-indigo-100 group-hover:text-indigo-600'
                }`}>
                  <Icon className="w-4 h-4" />
                </div>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-indigo-50 bg-indigo-50/30">
          <div className="p-3.5 rounded-2xl bg-white border border-indigo-100 flex items-center justify-between shadow-xs">
            <div className="flex items-center space-x-2.5">
              <span className="w-3 h-3 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50 animate-ping"></span>
              <span className="text-xs font-bold text-slate-700">Gateway Online</span>
            </div>
            <span className="text-[10px] bg-gradient-to-r from-pink-500 to-purple-500 text-white px-2 py-0.5 rounded-full font-bold shadow-xs">v2.5 Pro</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 ml-72 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-20 bg-white/80 backdrop-blur-xl border-b border-indigo-100 px-8 flex items-center justify-between sticky top-0 z-10 shadow-xs">
          <div className="flex items-center space-x-4">
            <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-pink-500 via-purple-500 to-cyan-400 text-white shadow-md shadow-purple-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 tracking-tight">
                {activeTab === 'dashboard' && '대시보드 개요 및 통계 센터'}
                {activeTab === 'deepseek' && 'DeepSeek AI (인스턴트 / 추론 / 비전) 스튜디오'}
                {activeTab === 'playground' && 'OpenAI 호환 API 테스트 Playground'}
                {activeTab === 'keys' && 'API 키 발급 및 예산 관리 센터'}
                {activeTab === 'providers' && 'AI 공급자 및 엔드포인트 라우팅'}
                {activeTab === 'logs' && '실시간 요청 트레이싱 및 디버깅 로그'}
                {activeTab === 'settings' && '통합 설정 및 영구 토큰 관리'}
              </h2>
              <p className="text-xs text-slate-500 font-medium">밝고 화사한 라이트 테마 • 영구 키 저장 시스템</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={fetchData}
              className="px-3.5 py-2 rounded-xl border border-indigo-200 hover:bg-indigo-50 text-indigo-600 font-semibold text-xs flex items-center space-x-2 transition-all shadow-xs"
              title="새로고침"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>새로고침</span>
            </button>
            <div className="px-4 py-2 rounded-2xl text-xs font-bold bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 text-white shadow-md shadow-indigo-500/20 flex items-center space-x-2">
              <Shield className="w-3.5 h-3.5" />
              <span>AI Studio Active</span>
            </div>
          </div>
        </header>

        {/* Content Body */}
        <div className="p-8 flex-1 overflow-y-auto space-y-8">
          {activeTab === 'dashboard' && (
            <div className="space-y-8 animate-fadeIn">
              {/* Logo Matching Vibrant Hero Banner */}
              <div className="relative overflow-hidden p-8 md:p-10 rounded-3xl bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 text-white shadow-xl shadow-purple-500/20 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
                <div className="absolute -left-10 -top-10 w-64 h-64 bg-pink-400/20 rounded-full blur-2xl pointer-events-none"></div>

                <div className="relative z-10 space-y-3 max-w-xl">
                  <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-white/20 text-white text-xs font-bold backdrop-blur-md border border-white/30 shadow-xs">
                    <Sparkles className="w-3.5 h-3.5 text-pink-300 animate-spin" />
                    <span>NEXUS AI Studio & DeepSeek Hub</span>
                  </div>
                  <h3 className="text-2xl md:text-3xl font-black tracking-tight">
                    한 번의 키 등록으로 영구 사용하는 AI 허브
                  </h3>
                  <p className="text-pink-100 text-sm leading-relaxed font-medium">
                    토큰은 설정(Settings) 탭에서 단 한 번만 입력하세요. 브라우저에 안전하게 저장되어 모든 요청에 자동으로 적용됩니다.
                  </p>
                </div>

                <div className="relative z-10 bg-white/15 p-5 rounded-3xl backdrop-blur-xl border border-white/30 flex flex-col items-center space-y-3 shadow-xl shrink-0">
                  <div className="relative">
                    <div className="absolute -inset-1 bg-gradient-to-r from-pink-400 to-cyan-300 rounded-2xl blur-xs opacity-75"></div>
                    <img
                      src="/public/assets/aistudio/images__4__426a5531.jpg"
                      alt="Logo"
                      className="relative w-20 h-20 rounded-2xl object-cover shadow-2xl border-2 border-white"
                    />
                  </div>
                  <span className="text-[11px] font-extrabold tracking-wider bg-white/20 px-3 py-1 rounded-full text-pink-100">AI Studio Edition</span>
                </div>
              </div>

              {/* Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
                {[
                  { title: '총 API 요청 수', value: stats?.totalRequests?.toLocaleString() || '1,540', color: 'text-pink-600', bg: 'bg-pink-50', border: 'border-pink-100' },
                  { title: '누적 토큰 사용량', value: '1.92M', color: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-100' },
                  { title: '예상 절감 비용', value: '$18.50', color: 'text-cyan-600', bg: 'bg-cyan-50', border: 'border-cyan-100' },
                  { title: '활성 API 키', value: `${keys.length}개`, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100' }
                ].map((s, i) => (
                  <div key={i} className={`p-6 rounded-3xl bg-white border ${s.border} shadow-sm hover:shadow-md transition-all flex flex-col justify-between`}>
                    <span className="text-xs font-bold text-slate-500">{s.title}</span>
                    <div className="mt-4 flex items-baseline justify-between">
                      <span className="text-2xl font-black text-slate-900">{s.value}</span>
                      <span className={`px-2.5 py-1 rounded-xl ${s.bg} ${s.color} font-extrabold text-xs`}>Active</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Base URL & Endpoint Copy Box */}
              <div className="p-6 md:p-8 rounded-3xl bg-white border border-indigo-100 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-black text-slate-900 flex items-center space-x-2.5">
                    <div className="p-2 rounded-xl bg-pink-100 text-pink-600">
                      <Globe className="w-5 h-5" />
                    </div>
                    <span>기본 베이스 주소 (Base URL & API Endpoints)</span>
                  </h3>
                  <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">클릭하여 복사</span>
                </div>

                <div className="p-5 rounded-2xl bg-slate-900 text-slate-100 font-mono text-xs space-y-3 shadow-inner">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                    <span className="text-slate-400"># DeepSeek Koyeb & OpenAI Base API URL</span>
                    <button
                      onClick={() => handleCopy(baseApiUrl)}
                      className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 hover:opacity-90 text-white font-bold text-xs flex items-center space-x-1.5 shadow-md transition-all"
                    >
                      {copiedText === baseApiUrl ? <Check className="w-3.5 h-3.5 text-white" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedText === baseApiUrl ? '복사 완료!' : '베이스 주소 복사'}</span>
                    </button>
                  </div>
                  <div className="text-cyan-400 font-bold select-all text-sm">{baseApiUrl}</div>

                  <div className="pt-2 text-slate-400"># 제공 엔드포인트 목록</div>
                  <div className="space-y-1 text-slate-300">
                    <div>- POST <span className="text-pink-400 font-bold">{baseApiUrl}/api/deepseek/instant</span> (인스턴트 채팅)</div>
                    <div>- POST <span className="text-pink-400 font-bold">{baseApiUrl}/api/deepseek/reasoning</span> (추론 / R1 스타일)</div>
                    <div>- POST <span className="text-pink-400 font-bold">{baseApiUrl}/api/deepseek/vision</span> (이미지 이해)</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'deepseek' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
              <div className="lg:col-span-1 p-6 md:p-8 rounded-3xl bg-white border border-indigo-100 shadow-sm space-y-5">
                <h3 className="text-base font-black text-slate-900 flex items-center space-x-2.5">
                  <div className="p-2 rounded-xl bg-purple-100 text-purple-600">
                    <Brain className="w-5 h-5" />
                  </div>
                  <span>DeepSeek API 스튜디오</span>
                </h3>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">AI 모드 선택</label>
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
                          className={`p-3 rounded-2xl border text-xs font-bold flex flex-col items-center space-y-1.5 transition-all ${
                            active
                              ? 'bg-gradient-to-br from-pink-500 to-purple-600 text-white border-transparent shadow-md shadow-purple-500/30'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-indigo-50 hover:text-indigo-600'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span>{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-indigo-900">영구 저장된 토큰 사용 중</span>
                    <button onClick={() => setActiveTab('settings')} className="text-xs font-bold text-pink-600 hover:underline">
                      설정에서 변경
                    </button>
                  </div>
                  <div className="text-xs font-mono text-slate-600 truncate bg-white p-2 rounded-xl border border-indigo-100">
                    {dsUserId.slice(0, 16)}••••••••••••
                  </div>
                </div>

                {dsMode === 'vision' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2">이미지 분석 URL</label>
                    <input
                      type="text"
                      value={dsImageUrl}
                      onChange={e => setDsImageUrl(e.target.value)}
                      className="w-full p-3.5 rounded-2xl border border-indigo-100 text-xs font-mono bg-indigo-50/30 focus:bg-white focus:ring-2 focus:ring-pink-500 outline-none transition-all"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">질문 프롬프트</label>
                  <textarea
                    rows={4}
                    value={dsPrompt}
                    onChange={e => setDsPrompt(e.target.value)}
                    className="w-full p-3.5 rounded-2xl border border-indigo-100 text-xs bg-indigo-50/30 focus:bg-white focus:ring-2 focus:ring-pink-500 outline-none transition-all"
                  />
                </div>

                <button
                  onClick={handleDeepSeekTest}
                  disabled={dsLoading}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 hover:opacity-95 text-white font-bold text-sm flex items-center justify-center space-x-2 shadow-lg shadow-purple-500/25 transition-all disabled:opacity-50"
                >
                  {dsLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                  <span>{dsLoading ? '응답 생성 중...' : 'DeepSeek 요청 전송'}</span>
                </button>
              </div>

              <div className="lg:col-span-2 p-6 md:p-8 rounded-3xl bg-white border border-indigo-100 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4 pb-3 border-b border-indigo-50">
                    <h3 className="text-base font-black text-slate-900">결과 출력 패널 (Response Output)</h3>
                    <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-gradient-to-r from-pink-100 to-purple-100 text-purple-700 uppercase">{dsMode} mode</span>
                  </div>

                  <div className="p-5 rounded-2xl min-h-[420px] bg-slate-900 text-slate-100 font-mono text-xs overflow-auto whitespace-pre-wrap shadow-inner">
                    {dsLoading ? (
                      <div className="flex items-center space-x-3 text-pink-400 animate-pulse">
                        <RefreshCw className="w-5 h-5 animate-spin" />
                        <span>Koyeb DeepSeek AI 스튜디오와 통신 중입니다...</span>
                      </div>
                    ) : dsResult ? (
                      JSON.stringify(dsResult, null, 2)
                    ) : (
                      <span className="text-slate-500">좌측에서 프롬프트를 입력하고 요청을 전송하세요. (키는 설정에서 한 번만 등록하면 영구 유지됩니다)</span>
                    )}
                  </div>
                </div>

                <div className="mt-6 p-4 rounded-2xl bg-gradient-to-r from-pink-50 via-purple-50 to-indigo-50 border border-indigo-100 text-xs text-indigo-900 font-medium">
                  ✨ <strong>자동 적용 완료:</strong> 설정 탭에 등록된 토큰이 모든 API 요청에 자동으로 반영됩니다.
                </div>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="max-w-2xl mx-auto p-8 rounded-3xl bg-white border border-indigo-100 shadow-sm space-y-6 animate-fadeIn">
              <div className="flex items-center space-x-3 pb-4 border-b border-indigo-50">
                <div className="p-3 rounded-2xl bg-gradient-to-tr from-pink-500 to-purple-600 text-white shadow-md">
                  <SettingsIcon className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">통합 설정 및 영구 키 관리 (Settings)</h3>
                  <p className="text-xs text-slate-500 font-medium">DeepSeek User Token을 단 한 번만 등록하면 브라우저에 영구 저장됩니다.</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">DeepSeek User Token (userID)</label>
                  <input
                    type="text"
                    value={dsUserId}
                    onChange={e => setDsUserId(e.target.value)}
                    placeholder="chat.deepseek.com의 localStorage userToken 값 입력"
                    className="w-full p-4 rounded-2xl border border-indigo-100 text-sm font-mono bg-indigo-50/30 focus:bg-white focus:ring-2 focus:ring-pink-500 outline-none transition-all shadow-xs"
                  />
                  <p className="text-xs text-slate-500 mt-1.5">
                    💡 chat.deepseek.com 접속 후 DevTools &gt; Application &gt; Local Storage에서 <code className="text-pink-600 font-bold">userToken</code> 값을 복사하여 붙여넣으세요.
                  </p>
                </div>

                {savedTokenSuccess && (
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center space-x-2 animate-fadeIn">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>DeepSeek User Token이 브라우저에 영구 저장되었습니다! 이제 매번 입력할 필요가 없습니다.</span>
                  </div>
                )}

                <div className="flex justify-end pt-4">
                  <button
                    onClick={() => handleSaveToken()}
                    className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 hover:opacity-95 text-white font-bold text-sm flex items-center space-x-2 shadow-lg shadow-purple-500/25 transition-all"
                  >
                    <Save className="w-4 h-4" />
                    <span>설정 저장 (영구 보관)</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'playground' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
              <div className="lg:col-span-1 p-6 md:p-8 rounded-3xl bg-white border border-indigo-100 shadow-sm space-y-4">
                <h3 className="text-base font-black text-slate-900 flex items-center space-x-2.5">
                  <div className="p-2 rounded-xl bg-cyan-100 text-cyan-600">
                    <Sliders className="w-5 h-5" />
                  </div>
                  <span>OpenAI 호환 설정</span>
                </h3>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">모델 선택</label>
                  <select
                    value={pgModel}
                    onChange={e => setPgModel(e.target.value)}
                    className="w-full p-3.5 rounded-2xl border border-indigo-100 text-sm bg-indigo-50/30 focus:bg-white outline-none"
                  >
                    <option value="deepseek-chat">deepseek-chat</option>
                    <option value="deepseek-reasoner">deepseek-reasoner</option>
                    <option value="gpt-4o">gpt-4o</option>
                    <option value="gpt-4o-mini">gpt-4o-mini</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">시스템 지시사항</label>
                  <textarea
                    rows={3}
                    value={pgSystemPrompt}
                    onChange={e => setPgSystemPrompt(e.target.value)}
                    className="w-full p-3.5 rounded-2xl border border-indigo-100 text-xs bg-indigo-50/30 focus:bg-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">메시지</label>
                  <textarea
                    rows={4}
                    value={pgMessage}
                    onChange={e => setPgMessage(e.target.value)}
                    className="w-full p-3.5 rounded-2xl border border-indigo-100 text-xs bg-indigo-50/30 focus:bg-white outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={handlePlaygroundTest}
                  disabled={pgLoading || !pgMessage.trim()}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:opacity-95 text-white font-bold text-sm shadow-md shadow-cyan-500/25 flex items-center justify-center space-x-2 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {pgLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                  <span>{pgLoading ? '요청 처리 중...' : '채팅 완료 요청 (Chat Completion)'}</span>
                </button>
              </div>

              <div className="lg:col-span-2 p-6 md:p-8 rounded-3xl bg-white border border-indigo-100 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4 pb-3 border-b border-indigo-50">
                    <h3 className="text-base font-black text-slate-900">OpenAI 표준 응답 결과</h3>
                    {pgLatency !== null && (
                      <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-cyan-50 text-cyan-700">
                        ⏱️ {pgLatency}ms
                      </span>
                    )}
                  </div>
                  <div className="p-5 rounded-2xl min-h-[420px] bg-slate-900 text-slate-100 font-mono text-xs overflow-auto whitespace-pre-wrap shadow-inner">
                    {pgLoading ? (
                      <div className="flex items-center space-x-3 text-cyan-400 animate-pulse">
                        <RefreshCw className="w-5 h-5 animate-spin" />
                        <span>/v1/chat/completions 엔드포인트로 요청을 전송하고 있습니다...</span>
                      </div>
                    ) : pgResult ? (
                      <div className={pgResult.error ? 'text-rose-400' : 'text-emerald-400'}>
                        {JSON.stringify(pgResult, null, 2)}
                      </div>
                    ) : (
                      <span className="text-slate-400">
                        좌측에서 모델과 메시지를 입력한 뒤 &apos;채팅 완료 요청&apos; 버튼을 클릭하세요.
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'keys' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-black text-slate-900">API 키 및 예산 관리</h3>
                  <p className="text-xs text-slate-500 font-medium">안전한 API 키 발급 및 사용량 한도를 관리하세요.</p>
                </div>
                <button
                  onClick={() => setShowKeyModal(true)}
                  className="px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:opacity-95 text-white font-bold text-sm flex items-center space-x-2 shadow-lg shadow-amber-500/25 transition-all"
                >
                  <Plus className="w-4 h-4" />
                  <span>새 API 키 발급</span>
                </button>
              </div>

              <div className="rounded-3xl bg-white border border-indigo-100 shadow-sm overflow-hidden">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-indigo-100 bg-indigo-50/50 text-slate-600">
                      <th className="p-4 font-bold">키 이름</th>
                      <th className="p-4 font-bold">API 키 (Secret)</th>
                      <th className="p-4 font-bold">예산 한도</th>
                      <th className="p-4 font-bold">상태</th>
                      <th className="p-4 font-bold text-right">관리</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-indigo-50">
                    {keys.map(k => (
                      <tr key={k.id} className="hover:bg-indigo-50/30 transition-all">
                        <td className="p-4 font-bold text-slate-900">{k.name}</td>
                        <td className="p-4 font-mono text-xs text-slate-600">
                          <div className="flex items-center space-x-2">
                            <span>{k.key}</span>
                            <button onClick={() => handleCopy(k.key)} className="p-1.5 rounded-xl border border-indigo-200 hover:bg-indigo-100 text-indigo-600 transition-all">
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                        <td className="p-4 font-black text-indigo-600">${k.budget}</td>
                        <td className="p-4"><span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">활성</span></td>
                        <td className="p-4 text-right">
                          <button onClick={() => handleDeleteKey(k.id)} className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 transition-all">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {showKeyModal && (
                <div className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs z-50 flex items-center justify-center p-4">
                  <div className="w-full max-w-md p-6 md:p-8 rounded-3xl bg-white border border-indigo-100 shadow-2xl space-y-4">
                    <h3 className="text-lg font-black text-slate-900">새 API 키 발급</h3>
                    <form onSubmit={handleCreateKey} className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-2">키 이름</label>
                        <input
                          type="text"
                          required
                          value={newKeyName}
                          onChange={e => setNewKeyName(e.target.value)}
                          placeholder="예: 크리에이티브 프로젝트 키"
                          className="w-full p-3.5 rounded-2xl border border-indigo-100 text-sm focus:ring-2 focus:ring-amber-500 outline-none bg-indigo-50/30"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-2">예산 ($)</label>
                        <input
                          type="number"
                          required
                          value={newKeyBudget}
                          onChange={e => setNewKeyBudget(e.target.value)}
                          className="w-full p-3.5 rounded-2xl border border-indigo-100 text-sm focus:ring-2 focus:ring-amber-500 outline-none bg-indigo-50/30"
                        />
                      </div>
                      <div className="flex justify-end space-x-3 pt-2">
                        <button type="button" onClick={() => setShowKeyModal(false)} className="px-4 py-2.5 rounded-2xl border border-slate-200 text-sm font-bold hover:bg-slate-100">취소</button>
                        <button type="submit" className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-sm font-bold shadow-md">발급</button>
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
                <h3 className="text-lg font-black text-slate-900">공급자 어댑터 관리</h3>
                <p className="text-xs text-slate-500 font-medium">연결된 AI 공급자 엔드포인트 설정입니다.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-6 md:p-8 rounded-3xl bg-white border border-indigo-100 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-black text-slate-900">DeepSeek Koyeb API Hub</h4>
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">정상 작동</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-900 text-slate-100 font-mono text-xs">
                    https://na-api-nue-api-e7bfd3f4.koyeb.app/api/deepseek
                  </div>
                  <div className="text-xs text-slate-500 font-medium">지원 모델: deepseek-chat, deepseek-reasoner, deepseek-vision</div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'logs' && (
            <div className="space-y-6 animate-fadeIn">
              <div>
                <h3 className="text-lg font-black text-slate-900">실시간 요청 로그</h3>
                <p className="text-xs text-slate-500 font-medium">최근 발생한 API 요청 트레이싱 내역입니다.</p>
              </div>

              <div className="rounded-3xl bg-white border border-indigo-100 shadow-sm overflow-hidden">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-indigo-100 bg-indigo-50/50 text-slate-600">
                      <th className="p-4 font-bold">시각</th>
                      <th className="p-4 font-bold">API 키</th>
                      <th className="p-4 font-bold">모델</th>
                      <th className="p-4 font-bold">공급자</th>
                      <th className="p-4 font-bold">토큰</th>
                      <th className="p-4 font-bold">비용</th>
                      <th className="p-4 font-bold text-right">상태</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-indigo-50">
                    {logs.map(l => (
                      <tr key={l.id} className="hover:bg-indigo-50/30 transition-all">
                        <td className="p-4 text-xs text-slate-500 font-medium">{new Date(l.timestamp).toLocaleTimeString()}</td>
                        <td className="p-4 font-bold text-slate-900">{l.apiKeyName}</td>
                        <td className="p-4 font-mono text-xs text-purple-600 font-bold">{l.model}</td>
                        <td className="p-4 text-xs font-medium">{l.provider}</td>
                        <td className="p-4 font-mono text-xs font-bold">{l.totalTokens} t</td>
                        <td className="p-4 font-mono text-xs text-emerald-600 font-bold">${l.cost.toFixed(4)}</td>
                        <td className="p-4 text-right"><span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700">200 OK</span></td>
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
