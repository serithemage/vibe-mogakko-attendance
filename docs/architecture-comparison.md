# 바이브 모각코 출석 체크 앱 — Cloudflare 아키텍처 비교

> **목표**: 비용 0원(Cloudflare Workers Free 플랜) + 유지보수 최소화 + GitHub 자동 배포 환경에서 **실시간 출석 피드·리액션·잔디 히트맵·리더보드**를 구현하기 위한 두 가지 아키텍처를 비교합니다.
> 낯선 개발 용어는 [쉬운 용어집 (Glossary)](glossary.md)을 함께 참고해 주세요.

## 공통 전제 스택

두 구성 모두 아래의 공통 기반 위에서 동작하며, **데이터 저장소와 실시간 처리의 역할 분담**만 다릅니다.

- **프론트엔드**: Svelte 5 (Runes) + Vite + Tailwind CSS (Cloudflare Workers Static Assets로 단일 배포)
- **백엔드 API**: Hono RPC + Effect-TS + Zod (TypeScript, Cloudflare Workers)
- **인증**: GitHub OAuth + HttpOnly JWT 쿠키 세션 + 초대 코드 검증
- **배포/운영**: GitHub `main` 브랜치 push 시 Cloudflare Workers 자동 배포

---

## 구성 1: D1 + Durable Object 하이브리드 (역할 분리형)

**"영구 저장과 통계는 D1(SQLite)이, 모임 중 실시간 중계는 Durable Object가"** 각각 전담하는 구조입니다.

### 아키텍처 구조도

```mermaid
flowchart TB
    User["멤버 브라우저 (10~30명)"]

    subgraph CF["Cloudflare Workers (단일 프로젝트 배포)"]
        Static["Static Assets\n(Svelte 5 + Vite UI)"]
        API["Hono RPC + Effect-TS\n(GitHub OAuth / 도메인 API)"]
        DO["Durable Object: SessionRoom\n(모임 세션별 실시간 룸)\n- WebSocket 연결 관리\n- 현재 접속자(Presence)\n- 체크인/리액션 브로드캐스트"]
        D1[("Cloudflare D1 (SQLite)\n- 멤버 / 초대코드\n- 세션 일정 (화/목/토)\n- 출석·회고 기록\n- 리액션 / 배지 / 리더보드")]
    end

    User -- "1. 페이지 로드" --> Static
    User -- "2. 체크인·회고·히트맵·리더보드 (HTTPS)" --> API
    User <-- "3. 실시간 피드·리액션·접속자 (WebSocket)" --> DO

    API -- "SQL 읽기/쓰기 (Drizzle ORM)" --> D1
    API -- "4. 변경 이벤트 알림 (체크인/리액션 발생)" --> DO
```

### 체크인 & 실시간 반영 흐름

```mermaid
sequenceDiagram
    actor A as 멤버 A
    participant API as Hono API
    participant D1 as D1 (SQLite)
    participant DO as SessionRoom (DO)
    actor B as 멤버 B (접속 중)

    A->>API: POST /api/checkins ("오늘 API 설계")
    API->>D1: 출석 기록 INSERT + 스트릭/배지 갱신
    D1-->>API: 저장 완료
    API->>DO: 브로드캐스트 요청 (새 체크인 이벤트)
    DO-->>A: WebSocket 푸시 (피드 업데이트)
    DO-->>B: WebSocket 푸시 (새로고침 없이 즉시 표시)
    API-->>A: 200 OK
```

### 구성 1 장단점

| 구분 | 내용 |
| :--- | :--- |
| **장점** | • **DB 운영이 매우 편함**: Cloudflare 대시보드(D1 Studio)와 CLI(`wrangler d1`)로 테이블 조회, 수동 보정, SQL 백업/복구가 쉬움<br>• **관심사 분리 명확**: 일반 CRUD·통계(히트맵, 월간 리더보드)는 D1으로, 실시간 기능만 DO로 깔끔하게 분리<br>• **Drizzle ORM 생태계 완벽 지원**: 마이그레이션 파일 관리가 정석적이고 안정적<br>• **장애 격리**: 혹시 실시간 WebSocket이 끊겨도 새로고침하면 D1에서 정확한 데이터를 즉시 불러옴 |
| **단점** | • **바인딩 2개 관리**: `wrangler.toml`에 D1과 DO 두 가지 리소스를 모두 설정해야 함<br>• **쓰기 경로 2단계**: 체크인/리액션 저장 시 `API → D1 저장 → DO 알림`으로 한 단계 더 거침 |

---

## 구성 2: SQLite Durable Object 단일 구성 (올인원형)

10~30명 단일 모임이라는 특성을 살려, **D1 없이 SQLite 내장 Durable Object 1개**(`MogakkoHub`)가 **DB 저장 + 비즈니스 로직 + 실시간 WebSocket**을 모두 처리하는 초미니멀 구조입니다.

### 아키텍처 구조도

```mermaid
flowchart TB
    User["멤버 브라우저 (10~30명)"]

    subgraph CF["Cloudflare Workers (단일 프로젝트 배포)"]
        Static["Static Assets\n(Svelte 5 + Vite UI)"]
        API["Hono RPC Router\n(GitHub OAuth / 요청 전달)"]

        subgraph DO["Durable Object: MogakkoHub (단일 인스턴스)"]
            WS["WebSocket Hub\n- 실시간 피드 브로드캐스트\n- 현재 접속자(Presence)"]
            Logic["출석·스트릭·배지·리더보드 로직\n(단일 스레드 강일관성)"]
            SQLite[("내장 SQLite 스토리지\n- 멤버 / 세션 / 출석\n- 회고 / 리액션 / 배지")]
            Logic --- SQLite
            Logic --- WS
        end
    end

    User -- "1. 페이지 로드" --> Static
    User -- "2. REST API (HTTPS)" --> API
    User <-- "3. 실시간 WebSocket" --> WS
    API -- "내부 RPC / Fetch 전달" --> Logic
```

### 체크인 & 실시간 반영 흐름

```mermaid
sequenceDiagram
    actor A as 멤버 A
    participant API as Hono Router
    participant DO as MogakkoHub (DO + SQLite)
    actor B as 멤버 B (접속 중)

    A->>API: POST /api/checkins ("오늘 API 설계")
    API->>DO: RPC 호출 (createCheckin)
    Note over DO: 같은 프로세스 내 SQLite에<br/>지연 0ms로 즉시 저장 + 스트릭 계산
    DO-->>A: WebSocket 푸시 (즉시 브로드캐스트)
    DO-->>B: WebSocket 푸시 (즉시 브로드캐스트)
    DO-->>API: 저장 결과 반환
    API-->>A: 200 OK
```

### 구성 2 장단점

| 구분 | 내용 |
| :--- | :--- |
| **장점** | • **극도로 단순한 인프라**: 별도 D1 생성·연결 없이 Workers + DO 하나로 끝<br>• **초저지연 & 강일관성**: 코드와 SQLite가 같은 메모리 공간에 있어 DB 네트워크 지연이 사실상 0ms, 동시 출석/리액션 경합(Race Condition) 원천 차단<br>• **저장 즉시 브로드캐스트**: DB에 쓰는 순간 바로 WebSocket으로 쏠 수 있어 코드가 간결함<br>• **Hibernation 지원**: 모임이 없는 시간에는 자동 절전되어 무료 한도를 거의 쓰지 않음 |
| **단점** | • **DB 직접 조회/백업이 불편함**: D1처럼 대시보드에서 테이블을 바로 열어 SQL을 날리기 어렵고, 별도 관리자 API/백업 엔드포인트를 만들어야 함<br>• **단일 병목 구조**: 모든 읽기/쓰기가 DO 인스턴스 1개를 통과 (10~30명에서는 전혀 문제없지만, 수천 명 규모로 커지면 설계 변경 필요)<br>• **마이그레이션 직접 관리**: DO 내부 SQLite 스키마 변경 시 코드 시작 시점에 마이그레이션이 돌도록 직접 구성해야 함 |

---

## 한눈에 보는 핵심 비교표

| 비교 항목 | 구성 1: D1 + Durable Object | 구성 2: SQLite Durable Object 단일 |
| :--- | :--- | :--- |
| **구성 요소 수** | Workers + D1 + Durable Object (3개) | Workers + Durable Object (2개) |
| **비용 (10~30명 규모)** | **무료** (Workers Free 플랜) | **무료** (Workers Free 플랜) |
| **일시정지(Pause) 위험** | 없음 (항상 활성) | 없음 (Hibernation 후 자동 깨어남) |
| **실시간 피드/리액션** | WebSocket 지원 (매우 빠름) | WebSocket 지원 (가장 빠름) |
| **동시성/데이터 정합성** | 높음 (SQL 트랜잭션) | 매우 높음 (단일 스레드 + SQLite) |
| **통계 쿼리 (잔디·리더보드)** | D1에서 바로 조회 (편리) | DO 내장 SQLite에서 조회 (빠름) |
| **대시보드 DB 조회/백업** | **매우 쉬움** (Cloudflare D1 콘솔 + CLI) | **다소 번거로움** (별도 Admin API 필요) |
| **스키마 마이그레이션** | Drizzle Kit + `wrangler d1 migrations` | 앱 코드 내 마이그레이션 실행 필요 |
| **로컬 개발/테스트 편의성** | `wrangler dev`로 로컬 D1+DO 시뮬레이션 | `wrangler dev`로 로컬 DO 시뮬레이션 |
| **유지보수 안정성** | ★★★★★ (표준적, 디버깅 쉬움) | ★★★★☆ (단순하지만 운영 도구 직접 필요) |

---

## 실전 운영 시나리오별 체감 차이

| 시나리오 | 구성 1 (D1 + DO) | 구성 2 (Single SQLite DO) |
| :--- | :--- | :--- |
| **20:00에 20명이 동시에 체크인** | D1에 저장 후 DO로 브로드캐스트. 지연 수십 ms 수준으로 체감 차이 거의 없음 | 같은 인스턴스 안에서 즉시 처리. 지연 최소화 |
| **멤버가 실수로 잘못 올린 기록을 운영자가 수정** | 관리자 화면뿐 아니라 Cloudflare D1 콘솔에서도 SQL 한 줄로 즉시 확인/수정 가능 | 반드시 앱 내 관리자 기능(API/UI)을 통해서만 수정 가능 |
| **정기 백업 또는 데이터 추출 (CSV/JSON)** | `wrangler d1 export` 명령어로 한 번에 SQL 덤프 가능 | 백업용 관리자 API를 직접 구현해야 함 |
| **모임이 2주 쉬었다가 재개** | D1·DO 모두 일시정지 없이 즉시 정상 동작 | DO Hibernation에서 즉시 깨어나 정상 동작 |

---

## 최종 선택 가이드

- <strong>구성 1 (D1 + Durable Object)</strong>을 추천하는 경우 **(장기 운영 추천)**:
  - 나중에 운영자가 데이터를 직접 확인·백업하거나, 기능을 조금씩 확장할 때 **디버깅과 유지보수가 가장 편한 정석 구조**를 원할 때
- <strong>구성 2 (SQLite Durable Object 단일)</strong>을 추천하는 경우:
  - D1 같은 별도 DB 리소스 자체를 두고 싶지 않고, **최소한의 구성 요소로 가장 현대적인 Cloudflare 네이티브(Stateful Edge) 구조**를 경험해보고 싶을 때
