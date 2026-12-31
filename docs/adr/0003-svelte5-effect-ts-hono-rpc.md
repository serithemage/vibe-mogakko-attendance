# ADR-0003: 풀스택 스택으로 Svelte 5 (Runes) + Effect-TS + Hono RPC 채택

- **상태**: 채택 (Accepted)
- **날짜**: 2026-12-31
- **결정자**: 바이브 모각코 운영자

---

## 1. 컨텍스트 (Context)

본 프로젝트는 실제 모임(바이브 모각코, 최대 20명)에서 지속적으로 운영되는 서비스이자, **풀스택 개발자로서의 아키텍처·설계·UX 역량을 증명하는 포트폴리오**입니다.

- Cloudflare Workers + D1 + Durable Objects 환경에서 **낮은 번들 크기·빠른 실행·높은 유지보수성**을 유지해야 합니다.
- 단순 CRUD 수준을 넘어, **프론트엔드 반응성 설계, 타입 안전한 백엔드 도메인 모델링(스트릭·배지·출석 규칙), 프론트↔백엔드 End-to-End 타입 안전성**을 일관되게 보여줄 수 있는 도전적이면서도 실용적인 스택이 필요합니다.

---

## 2. 결정 (Decision)

프론트엔드에 **Svelte 5 (Runes)**, 백엔드 도메인 레이어에 **Effect-TS**, API·실시간 계약 연결에 **Hono RPC + Zod**를 채택합니다.

1. **프론트엔드 — Svelte 5 (Runes) + Vite + Tailwind CSS**:
   - `$state`, `$derived`, `$effect` Runes 기반의 세밀한 반응성(Fine-grained Reactivity)으로 실시간 체크인 피드, 이모지 리액션(Optimistic UI), 현재 접속자(Presence)를 간결하게 구현합니다.
   - 컴파일러 기반 초경량 번들로 Cloudflare Workers Static Assets 서빙에 최적화됩니다.
2. **백엔드 도메인 레이어 — Effect-TS**:
   - 비즈니스 로직(체크인 시간 검증, 스트릭·배지 계산, 세션 예외 처리)을 `Effect.Effect<Success, DomainError, Requirements>` 형태로 모델링합니다.
   - 도메인 에러(`CheckinWindowClosedError`, `InvalidInviteCodeError`, `SessionCancelledError` 등)를 `Data.TaggedError`로 명시해 `try/catch` 누락을 컴파일 타임에 방지합니다.
   - `D1Service`, `SessionRoomService`, `ClockService` 등을 `Context.Tag`로 추상화해 Cloudflare 런타임 없이도 핵심 도메인 로직을 단위 테스트할 수 있게 합니다.
3. **End-to-End 타입 안전성 — Hono RPC + 공유 Zod 스키마**:
   - Hono 라우터의 `AppType`을 프론트엔드 `hc<AppType>` 클라이언트로 공유하여 API 요청/응답 타입을 자동 추론합니다.
   - Durable Object WebSocket 이벤트(체크인·회고·리액션·Presence) 역시 공유 패키지의 Zod 스키마로 정의해 서버와 클라이언트가 동일한 계약을 사용합니다.

---

## 3. 고려한 대안 (Considered Alternatives)

### 대안 A: React + 일반 Hono (`try/catch` 기반 서비스)
- **장점**: 가장 보편적이고 학습 비용이 낮음.
- **기각 사유**: 포트폴리오 관점에서 기술적 변별력이 약하며, 에러 처리와 의존성 주입이 컨벤션에 의존하게 됨.

### 대안 B: Rust (`workers-rs` WASM) 백엔드 + Svelte 5 프론트엔드
- **장점**: 시스템 언어 + Edge WASM 조합으로 강력한 기술적 임팩트.
- **기각 사유**: 프론트(TS)와 백엔드(Rust)가 이원화되어 End-to-End 타입 공유와 모임 운영 중 빠른 기능 개선(유지보수 최소화) 측면에서 오버헤드가 큼. 풀스택 포트폴리오에서는 단일 언어(TypeScript) 생태계에서 아키텍처 깊이를 극대화하는 편이 실전성과 완성도 균형이 더 좋음.

### 대안 C: Gleam 풀스택 (Gleam + Lustre)
- **장점**: 순수 함수형 언어로서의 신선함.
- **기각 사유**: Cloudflare D1·Durable Objects WebSocket Hibernation 생태계 및 UI 라이브러리 성숙도가 아직 얇아, 실제 운영 서비스의 유지보수 리스크가 있음.

---

## 4. 결과 및 트레이드오프 (Consequences)

### 긍정적 결과
- **명확한 풀스택 차별화**: 최신 컴파일러 프론트엔드(Svelte 5) + 함수형 백엔드 아키텍처(Effect-TS) + End-to-End 타입 안전성(Hono RPC/Zod) + Edge 실시간 인프라(D1/DO)의 조합을 한 프로젝트에 응집할 수 있습니다.
- **높은 테스트 용이성**: `ClockService`와 `D1Service`를 Effect `Layer`로 교체해 KST 19:50~22:00 체크인 경계 시간, 휴강 시 스트릭 유지, 배지 부여 조건 등을 결정론적으로 테스트할 수 있습니다.
- **유지보수성 확보**: API나 WebSocket 페이로드를 수정하면 프론트엔드에서 즉시 타입 에러가 발생해 회귀 버그를 사전에 차단합니다.

### 부정적 결과 및 완화 방안
- **Effect-TS 초기 학습 곡선 및 코드 장황함**:
  - *완화*: Hono HTTP 경계(라우터/미들웨어)는 단순하게 유지하고, **Effect-TS는 도메인 서비스·에러 모델링·의존성 주입 레이어에만 집중 적용**하여 과도한 추상화를 피합니다.
- **Svelte 5 Runes 패턴 숙지 필요**:
  - *완화*: Svelte 4 문법(`export let`, `$:`)을 혼용하지 않고 프로젝트 전체를 **Svelte 5 Runes 전용**으로 통일합니다.
