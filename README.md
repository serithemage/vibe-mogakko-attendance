# 바이브 모각코 출석 체크 앱 (Vibe Mogakko Attendance)

주 3회(화·목·토 20:00~22:00) 온라인으로 모여 각자 프로젝트를 진행하는 개발자 모임 <strong>바이브 모각코</strong>의 참여를 독려하기 위한 풀스택 출석 체크 웹앱입니다.

## 주요 문서

- [제품 요구사항 정의서 (PRD)](PRD.md)
- [쉬운 용어집 (Glossary)](docs/glossary.md)
- [Cloudflare 아키텍처 비교](docs/architecture-comparison.md)
- [ADR-0001: Cloudflare Workers + D1 + Durable Objects 하이브리드 아키텍처](docs/adr/0001-cloudflare-d1-durable-objects.md)
- [ADR-0002: GitHub OAuth + 초대 코드 기반 경량 인증](docs/adr/0002-github-oauth-invite-code-auth.md)
- [ADR-0003: 풀스택 스택으로 Svelte 5 (Runes) + Effect-TS + Hono RPC 채택](docs/adr/0003-svelte5-effect-ts-hono-rpc.md)

## 기술 스택

- <strong>프론트엔드</strong>: Svelte 5 (Runes), Vite 7, TypeScript, Tailwind CSS v4, Lucide Icons
- <strong>백엔드 · 도메인</strong>: Hono (Hono RPC), Effect-TS (<code>Context.Service</code> + <code>Data.TaggedError</code>), Zod
- <strong>데이터베이스 · 실시간</strong>: Cloudflare D1 (SQLite) + Drizzle ORM, Cloudflare Durable Objects (<code>SessionRoom</code> WebSocket Hibernation)
- <strong>인증</strong>: GitHub OAuth 2.0 + HttpOnly JWT 쿠키 + 초대 링크(<code>?code=...</code>)
- <strong>운영자 기본 설정</strong>: <code>serithemage</code> (<code>serithemage@gmail.com</code>)

## 로컬 실행 방법

```bash
# 1. 의존성 설치
pnpm install

# 2. 로컬 D1 SQLite 마이그레이션 적용
pnpm db:migrate:local

# 3. 풀스택 개발 서버 실행 (Vite + Cloudflare Workers + 로컬 D1 + DO)
pnpm dev
```

- <code>.dev.vars</code>에 GitHub OAuth 키를 넣지 않은 상태에서는 <strong>로컬 개발 로그인</strong>(운영자 <code>serithemage@gmail.com</code> 원클릭 로그인 및 초대 코드 <code>VIBE2026</code> 멤버 가입 테스트)으로 바로 모든 기능을 체험할 수 있습니다.
- 단위 테스트, 타입 체크, 풀스택 E2E 테스트:
  ```bash
  pnpm check && pnpm test && pnpm build
  pnpm test:e2e
  ```

## 프로덕션 배포 가이드 (Cloudflare Workers Free)

1. <strong>D1 데이터베이스 생성</strong>
   ```bash
   pnpm exec wrangler d1 create vibe-mogakko-db
   ```
   출력된 <code>database_id</code>를 <code>wrangler.toml</code>에 반영합니다.

2. <strong>GitHub OAuth App 등록</strong>
   - GitHub Settings → Developer settings → OAuth Apps → New OAuth App
   - Authorization callback URL: <code>https://&lt;배포-도메인&gt;/api/auth/github/callback</code>

3. <strong>Cloudflare Workers Secrets 등록</strong>
   ```bash
   pnpm exec wrangler secret put GITHUB_CLIENT_ID
   pnpm exec wrangler secret put GITHUB_CLIENT_SECRET
   pnpm exec wrangler secret put JWT_SECRET
   pnpm exec wrangler secret put APP_URL
   ```

4. <strong>GitHub Actions 자동 배포 활성화</strong>
   - GitHub Repository Settings → Secrets: <code>CLOUDFLARE_API_TOKEN</code> (최소 권한 Scoped Token), <code>CLOUDFLARE_ACCOUNT_ID</code> 등록
   - GitHub Repository Settings → Variables: <code>ENABLE_CLOUDFLARE_DEPLOY=true</code>, <code>PROD_APP_URL=https://&lt;배포-도메인&gt;</code> (배포 후 스모크 테스트용) 설정

## 기여 및 라이선스

- 기여 방법은 [CONTRIBUTING.md](CONTRIBUTING.md)를 참고해 주세요.
- 본 프로젝트는 [MIT License](LICENSE)를 따릅니다.
