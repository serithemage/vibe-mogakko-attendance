# 기여 가이드 (Contributing Guide)

<strong>바이브 모각코 출석 체크 앱</strong>에 관심을 가져주셔서 감사합니다! 버그 제보, 기능 제안, 문서 개선, 코드 기여 모두 환영합니다.

---

## 1. 시작하기 (로컬 개발 환경)

### 사전 요구사항
- Node.js 22+
- pnpm 10+

### 설치 및 실행
```bash
# 1. 저장소 클론 및 의존성 설치
git clone https://github.com/serithemage/vibe-mogakko-attendance.git
cd vibe-mogakko-attendance
pnpm install

# 2. 로컬 D1 SQLite 마이그레이션 적용
pnpm db:migrate:local

# 3. 풀스택 로컬 실행 (Cloudflare Workers + D1 + Durable Object + Svelte 5)
pnpm preview
# 또는 프론트엔드 HMR과 Worker를 함께 실행:
# 터미널 1: pnpm dev:worker
# 터미널 2: pnpm dev
```

로컬 실행 시 <code>.dev.vars</code>에 GitHub OAuth 키가 없어도 <strong>로컬 개발 로그인</strong>으로 모든 기능을 테스트할 수 있습니다.

---

## 2. 개발 및 아키텍처 원칙

기여 전에 주요 설계 문서를 가볍게 확인해 주세요.
- [PRD.md](PRD.md) · [쉬운 용어집](docs/glossary.md)
- [ADR-0001 (Cloudflare D1 + DO)](docs/adr/0001-cloudflare-d1-durable-objects.md)
- [ADR-0002 (GitHub OAuth + JWT)](docs/adr/0002-github-oauth-invite-code-auth.md)
- [ADR-0003 (Svelte 5 + Effect-TS + Hono RPC)](docs/adr/0003-svelte5-effect-ts-hono-rpc.md)

### 코드 작성 규칙
- <strong>프론트엔드 (Svelte 5)</strong>: Svelte 4 문법(<code>export let</code>, <code>$:</code>) 대신 <strong>Svelte 5 Runes</strong>(<code>$state</code>, <code>$derived</code>, <code>$effect</code>, <code>$props</code>)를 사용합니다.
- <strong>백엔드 도메인 (Effect-TS)</strong>: 핵심 비즈니스 규칙과 에러는 <code>src/worker/domain/</code>에 <code>Data.TaggedError</code>와 순수 <code>Effect</code>로 작성하고 단위 테스트를 함께 추가합니다.
- <strong>공유 스키마</strong>: API 요청·응답 및 WebSocket 이벤트 계약은 <code>src/shared/schemas.ts</code>의 Zod 스키마로 관리합니다.
- <strong>문서 마크다운</strong>: 한글 조사와 문장부호가 인접한 볼드 렌더링 깨짐을 방지하기 위해 <code>**</code> 대신 <code>&lt;strong&gt;...&lt;/strong&gt;</code> 태그를 사용합니다.

---

## 3. 브랜치 & 커밋 컨벤션

### 브랜치 네이밍
- 기능 추가: <code>feat/이슈번호-간단한-설명</code>
- 버그 수정: <code>fix/이슈번호-간단한-설명</code>
- 문서/설정: <code>docs/...</code>, <code>chore/...</code>

### 커밋 메시지 (Conventional Commits)
```text
feat(api): add weekly streak bonus badge

Closes #12
```
- 허용 타입: <code>feat</code>, <code>fix</code>, <code>docs</code>, <code>refactor</code>, <code>test</code>, <code>chore</code>, <code>ci</code>
- 하나의 커밋은 가급적 하나의 이슈 또는 논리적 변경 단위로 분리합니다.

---

## 4. Pull Request 제출 전 체크리스트

PR을 올리기 전에 아래 검증 명령이 모두 통과하는지 확인해 주세요.

```bash
pnpm check      # Svelte 5 + TypeScript 타입 체크 (0 errors, 0 warnings)
pnpm test       # Effect-TS 도메인 단위 테스트 (Vitest)
pnpm build      # 프로덕션 클라이언트 빌드
pnpm test:e2e   # Playwright 풀스택 E2E 테스트
```

PR을 생성하면 GitHub Actions CI가 동일한 검증 파이프라인을 자동으로 실행합니다.

---

## 5. 라이선스

본 프로젝트에 기여한 모든 코드는 [MIT License](LICENSE)를 따릅니다.
