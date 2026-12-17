# AGENTS & DEVELOPMENT GUIDELINES (NEXUS AI GATEWAY)

## 1. 개발 에이전트 행동 원칙
1. **정확성과 무결성**: 가짜 데이터나 목(Mock) 응답 대신 실제로 동작하는 API 프록시와 로컬/클라우드 어댑터를 구현합니다.
2. **모듈화**: 백엔드 라우터, 어댑터, 스토리지(인메모리 + 파일/localStorage 지속성), 프론트엔드 컴포넌트를 명확히 분리합니다.
3. **보안**: API 키는 서버 환경 변수 또는 안전한 관리자 설정에 보관하며, 클라이언트 노출을 최소화합니다.
4. **한국어 지원 & UI/UX**: 관리자 대시보드는 전문적인 SaaS 스타일(Tailwind CSS, 다크모드/라이트모드, 반응형 레이아웃)로 한국어 인터페이스를 기본 제공합니다.
5. **테스트 및 검증**: 코드 변경 후 빌드와 타입 검사 (`compile_applet`, `lint_applet`)를 수행합니다.

## 2. 개발 체크리스트 (Development Checklist)
- [x] 프로젝트 구조 분석 및 아키텍처 설계 (`ARCHITECTURE.md`)
- [ ] 백엔드 Express 서버 (`server.ts`) 구현
  - [ ] OpenAI 호환 엔드포인트 (`/v1/models`, `/v1/chat/completions`, `/v1/embeddings`)
  - [ ] 공급자 어댑터 (OpenAI, Anthropic, Gemini, DeepSeek, Ollama, OpenRouter 등)
  - [ ] 토큰 사용량 및 비용 집계 엔진
  - [ ] API 키 관리 및 인증 미들웨어
  - [ ] 실시간 요청 로깅 및 통계 API (`/api/stats`, `/api/keys`, `/api/providers`, `/api/logs`)
- [ ] 프론트엔드 대시보드 UI 구현 (`src/App.tsx` 및 컴포넌트들)
  - [ ] 대시보드 홈 (핵심 지표, 사용량 차트, 빠른 상태)
  - [ ] API 키 관리 화면 (생성, 복사, 예산 설정, 삭제)
  - [ ] 공급자 및 모델 관리 화면 (엔드포인트, API Key 설정, 로컬 모델 연동)
  - [ ] 실시간 요청 로그 및 트레이싱 뷰어
  - [ ] LLM Playground (멀티 모델 비교, 스트리밍 응답, 토큰/비용 측정)
  - [ ] 비용 및 예산 분석 화면
  - [ ] 다크/라이트 모드 지원
- [ ] 빌드 검증 및 테스트 실행 (`compile_applet`)
