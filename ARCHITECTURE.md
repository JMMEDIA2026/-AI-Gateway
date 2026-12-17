# NEXUS AI Gateway Architecture

## 1. 개요 (Overview)
NEXUS AI Gateway는 OpenRouter와 LiteLLM의 핵심 기능을 결합한 독립형 멀티 모델 AI 라우터 플랫폼입니다. 하나의 표준화된 OpenAI 호환 API (`/v1/chat/completions`, `/v1/models`, `/v1/embeddings`)를 제공하며, 백엔드 프록시 엔진을 통해 다양한 AI 공급자(OpenAI, DeepSeek, Anthropic Claude, Google Gemini, xAI Grok, Qwen, Mistral, OpenRouter, Ollama, LM Studio 및 커스텀 엔드포인트)로 요청을 지능적으로 라우팅합니다.

## 2. 시스템 구성도 (System Architecture)
```
┌────────────────────────────────────────────────────────┐
│                   NEXUS Admin & Playground             │
│                 (React 19 + Tailwind CSS)              │
└──────────────────────────┬─────────────────────────────┘
                           │ HTTP / JSON API
┌──────────────────────────▼─────────────────────────────┐
│                 Express Gateway Server                 │
│                      (server.ts)                       │
├──────────────────┬──────────────────┬──────────────────┤
│  API Key Auth &  │ Provider Adapter │  Real-time Usage │
│  Rate Limiter    │     Engine       │ & Cost Analytics │
├──────────────────┴──────────────────┴──────────────────┤
│           OpenAI-Compatible Proxy Endpoints            │
│  - GET  /v1/models                                     │
│  - POST /v1/chat/completions                           │
│  - POST /v1/embeddings                                 │
└──────────────────────────┬─────────────────────────────┘
                           │
         ┌─────────────────┼─────────────────┐
         ▼                 ▼                 ▼
   [Cloud APIs]      [Local LLMs]     [Custom Endpoints]
   - OpenAI          - Ollama         - vLLM / TGI
   - DeepSeek        - LM Studio      - Custom OpenAI
   - Anthropic       - llama.cpp
   - Gemini, Grok, etc.
```

## 3. 핵심 모듈 (Core Modules)
1. **API Gateway & Router (`server.ts` / `src/server/`)**:
   - OpenAI 호환 엔드포인트 처리
   - API Key (`nx-proj-...`) 인증 및 권한 확인
   - Provider별 어댑터 (OpenAI, Anthropic, Gemini, Ollama, DeepSeek 등)를 통한 요청 변환 및 포워딩
   - 스트리밍 (`text/event-stream`) 및 논스트리밍 응답 지원
   - 토큰 사용량 (`prompt_tokens`, `completion_tokens`, `total_tokens`) 자동 집계 및 비용 계산

2. **Provider Adapters**:
   - OpenAI 표준 포맷과 각 AI 공급자 고유 API 포맷 간의 자동 변환 (예: Anthropic Messages API -> OpenAI Chat Completions 포맷)
   - 로컬 엔드포인트 (Ollama `http://localhost:11434/v1`, LM Studio) 지원

3. **Admin Dashboard & Management (`src/components/`)**:
   - 대시보드 요약 (총 요청 수, 토큰 사용량, 총 비용, 활성 모델 수)
   - API 키 관리 (생성, 삭제, 권한 설정, 예산 한도 설정)
   - 공급자 및 모델 매핑 관리 (엔드포인트 URL, API Key 설정, 기본 모델 설정)
   - 실시간 요청 로그 및 트레이싱 (Latency, Token, Cost, Status Code)
   - LLM Playground (프롬프트 테스트, 모델 비교, 시스템 프롬프트 설정)
   - 비용 분석 및 통계 차트
