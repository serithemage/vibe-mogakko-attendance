# AGENTS.md — 바이브 모각코 출석 체크 앱 에이전트 가이드

이 문서는 Antigravity, Claude Code, Codex 등 모든 AI 에이전트가 이 저장소에서 작업할 때 반드시 지켜야 하는 프로젝트 규칙(Harness)을 정의합니다.

---

## 1. 아키텍처 불변 규칙

- <strong>프론트엔드 (Svelte 5 Runes 전용)</strong>: <code>src/**/*.svelte</code>에서 Svelte 4 레거시 문법(<code>export let</code>, <code>$:</code>, <code>{@const}</code>)을 사용하지 않는다. <code>$state</code>, <code>$derived</code>, <code>$effect</code>, <code>$props</code>만 사용한다.
- <strong>백엔드 도메인 (Effect-TS v4)</strong>: 이 프로젝트는 <code>effect@^4</code>를 사용한다. 서비스 정의는 <code>Context.Service</code>, 에러 처리는 <code>Effect.catch</code>와 <code>Data.TaggedError</code>를 사용한다(v3의 <code>Context.Tag</code>, <code>Effect.catchAll</code> 금지).
- <strong>결정론적 시간 처리 (KST)</strong>: 모든 날짜·시간 규칙은 <code>Asia/Seoul</code>(KST) 기준이며, <code>src/worker/domain/mogakko.ts</code>에서 <code>new Date()</code>를 직접 호출하지 않고 <code>ClockService</code>를 주입받아 사용한다.
- <strong>스트릭 불변식</strong>: 운영자가 휴강(<code>cancelled</code>) 처리한 세션은 연속 출석(스트릭)을 끊지 않고 유지한다.
- <strong>End-to-End 타입 계약</strong>: API 요청·응답 또는 Durable Object WebSocket 이벤트를 추가·수정할 때는 반드시 <code>src/shared/schemas.ts</code>의 Zod 스키마부터 갱신한다.
- <strong>마크다운 볼드체 규칙</strong>: 마크다운 문서 작성·수정 시 볼드 강조는 <code>**...**</code> 대신 HTML <code>&lt;strong&gt;...&lt;/strong&gt;</code> 태그를 사용한다.

---

## 2. 필수 검증 게이트 (완료 전 반드시 통과)

코드를 수정한 뒤 작업을 끝내기 전에 아래 단일 검증 명령을 실행해 모두 통과해야 한다.

```bash
pnpm verify
```

(<code>pnpm verify</code>는 <code>pnpm harness</code> → <code>pnpm check</code> → <code>pnpm test</code> → <code>pnpm build</code> → <code>wrangler deploy --dry-run</code>을 순서대로 실행한다.)

- UI, API, 실시간 WebSocket 흐름을 변경한 경우 <code>pnpm test:e2e</code>도 함께 실행해 Playwright 2탭 실시간 동기화 테스트 통과를 확인한다.
- 로컬 D1 상태가 꼬였을 때는 <code>pnpm db:reset:local</code>로 1초 만에 초기화한다.

---

## 3. 안전 가드레일 (승인 없이 실행 금지)

- <code>.dev.vars</code>, API 키, 시크릿 값을 절대 커밋하거나 로그에 출력하지 않는다.
- <code>pnpm db:migrate:remote</code>, <code>pnpm run deploy</code>, <code>wrangler secret put</code> 등 원격 Cloudflare 프로덕션 상태를 변경하는 명령은 사용자의 명시적 지시가 있을 때만 실행한다.
- <code>wrangler.toml</code>의 프로덕션 <code>database_id</code>를 임의로 변경하거나 삭제하지 않는다.
