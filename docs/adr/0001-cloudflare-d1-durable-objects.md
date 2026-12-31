# ADR-0001: Cloudflare Workers + D1 + Durable Objects 하이브리드 아키텍처 채택

- **상태**: 채택 (Accepted)
- **날짜**: 2026-12-31
- **결정자**: 바이브 모각코 운영자

---

## 1. 컨텍스트 (Context)

바이브 모각코 출석 체크 웹앱은 다음과 같은 운영 조건과 기능 요구사항을 가지고 있습니다.

- **규모**: 최대 20명 내외의 소규모 온라인 개발자 모임, 주 3회(화·목·토 20:00~22:00) 집중 사용
- **기능 요구사항**:
  - GitHub OAuth 기반 로그인 및 초대 코드 가입
  - 체크인(오늘 할 일) / 회고(선택) CRUD
  - 모임 시간 중 실시간 피드 갱신, 이모지 리액션, 현재 접속자(Presence) 표시
  - GitHub 잔디 스타일 출석 히트맵, 연속 출석(스트릭), 주간/월간 리더보드, 배지
- **운영 제약조건**:
  - **비용 0원** (무료 티어로 지속 운영)
  - **유지보수 최소화** (서버 관리·DB 일시정지 복구 등 수동 개입 제거)
  - **GitHub 중심 워크플로우** (GitHub 리포지토리 push 시 자동 배포)

---

## 2. 결정 (Decision)

**Cloudflare Workers 단일 프로젝트**에 <strong>D1 (SQLite)</strong>과 <strong>Durable Objects (<code>SessionRoom</code>)</strong>를 결합한 하이브리드 아키텍처를 채택합니다.

- **프론트엔드**: Svelte 5 (Runes) + Vite + Tailwind CSS → Cloudflare Workers Static Assets로 함께 서빙
- **백엔드 API**: Hono RPC + Effect-TS + Zod (TypeScript)
- **영구 데이터 & 통계**: Cloudflare D1 (SQLite) + Drizzle ORM
- **실시간 브로드캐스트 & Presence**: Cloudflare Durable Objects (`SessionRoom`, WebSocket Hibernation API)
- **배포**: GitHub 연동 Cloudflare Workers 자동 배포

### 역할 분리 원칙
1. 모든 상태 변경(체크인, 회고, 리액션, 세션 관리)은 <strong>D1을 단일 진실 공급원(Source of Truth)</strong>으로 저장합니다.
2. 저장이 완료되면 해당 세션의 <strong>Durable Object (<code>SessionRoom</code>)</strong>에 변경 이벤트를 전달해 연결된 WebSocket 클라이언트에 실시간 브로드캐스트합니다.

---

## 3. 고려한 대안 (Considered Alternatives)

### 대안 A: Next.js + Supabase + Vercel
- **장점**: Auth·DB·Realtime을 한 번에 제공, 초기 구축 속도 빠름.
- **기각 사유**:
  - Supabase 무료 티어는 <strong>7일간 비활성 시 프로젝트가 자동 일시정지(Pause)</strong>되어, 휴회 기간 발생 시 수동 복구가 필요함(유지보수 최소화 원칙 위배).
  - Vercel과 Supabase 2개 플랫폼을 별도로 관리해야 함.

### 대안 B: Next.js + Auth.js + Prisma + Neon (PostgreSQL) + Vercel
- **장점**: Neon은 자동 절전 후 요청 시 자동 복구(Auto-wake)되어 Pause 이슈가 없음.
- **기각 사유**:
  - Vercel + Neon 2개 플랫폼 관리가 필요하며, 실시간 피드/리액션을 위해 별도 폴링 또는 외부 실시간 서비스가 필요함.

### 대안 C: Cloudflare SQLite Durable Object 단일 구성 (D1 미사용)
- **장점**: D1 없이 DO 1개에 DB와 WebSocket을 통합해 구성 요소가 가장 단순하고 지연이 0ms에 가까움.
- **기각 사유**:
  - Cloudflare 대시보드에서 테이블을 직접 조회·수정하거나 `wrangler d1 export`로 간편하게 백업하기 어려움.
  - 스키마 마이그레이션과 운영자 데이터 보정용 도구를 모두 앱 코드로 직접 구현해야 해, 장기 유지보수 관점에서 D1 병행보다 손이 더 감.

---

## 4. 결과 및 트레이드오프 (Consequences)

### 긍정적 결과
- **단일 플랫폼·비용 0원**: 프론트엔드, API, DB(D1), 실시간 WebSocket(DO)을 모두 Cloudflare Workers Free 플랜 한 곳에서 무료로 운영합니다.
- **일시정지(Pause) 걱정 없음**: 장기간 미접속해도 DB가 멈추지 않으며, DO는 WebSocket Hibernation으로 유휴 시간 리소스를 소모하지 않습니다.
- **운영·디버깅 편의성**: Cloudflare D1 콘솔과 `wrangler d1` CLI로 출석 데이터 조회, 수동 보정, SQL 백업, Drizzle 마이그레이션이 매우 간편합니다.
- **장애 격리**: 실시간 WebSocket(DO)에 일시적 문제가 생겨도 핵심 출석·히트맵·리더보드(D1)는 독립적으로 정상 동작합니다.

### 부정적 결과 및 완화 방안
- **쓰기 경로 2단계 (`API → D1 → DO 알림`)**:
  - *완화*: 최대 20명 규모에서 추가 지연은 수십 ms 수준으로 체감 불가하며, D1 저장 성공 후 DO 브로드캐스트 실패 시에도 클라이언트가 새로고침 또는 재연결 시 D1 최신 상태를 동기화하도록 설계합니다.
- **Cloudflare Workers Free 일일 한도 초과 시 차단**:
  - *완화*: 20명 × 주 3회 기준 예상 사용량은 무료 한도(Workers 10만 요청/일, D1 500만 읽기/일, DO 10만 요청/일)의 1% 미만입니다.
