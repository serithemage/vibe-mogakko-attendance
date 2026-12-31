# 바이브 모각코 출석 체크 앱 (Vibe Mogakko Attendance)

주 3회(화·목·토 20:00~22:00) 온라인으로 모여 각자 프로젝트를 진행하는 개발자 모임 **바이브 모각코**의 참여를 독려하기 위한 출석 체크 웹앱입니다.

> **Frontend-Driven Development** 방식으로 1단계(Svelte 5 인터랙티브 목업)를 먼저 완성했으며, 2단계에서 Cloudflare Workers + D1 + Durable Objects + Effect-TS 백엔드를 연결할 예정입니다.

## 주요 문서

- [제품 요구사항 정의서 (PRD)](PRD.md)
- [쉬운 용어집 (Glossary)](docs/glossary.md)
- [Cloudflare 아키텍처 비교](docs/architecture-comparison.md)
- [ADR-0001: Cloudflare Workers + D1 + Durable Objects 하이브리드 아키텍처](docs/adr/0001-cloudflare-d1-durable-objects.md)
- [ADR-0002: GitHub OAuth + 초대 코드 기반 경량 인증](docs/adr/0002-github-oauth-invite-code-auth.md)
- [ADR-0003: 풀스택 스택으로 Svelte 5 (Runes) + Effect-TS + Hono RPC 채택](docs/adr/0003-svelte5-effect-ts-hono-rpc.md)

## 기술 스택

- **프론트엔드 (1단계 완료)**: Svelte 5 (Runes), Vite, TypeScript, Tailwind CSS v4, Lucide Icons
- **백엔드 · 인프라 (2단계 예정)**: Hono RPC, Effect-TS, Zod, Drizzle ORM, Cloudflare Workers + D1 (SQLite) + Durable Objects (WebSocket Hibernation)

## 로컬 실행 방법

```bash
pnpm install
pnpm dev
```

브라우저에서 출력되는 로컬 주소(기본 `http://localhost:5173`)로 접속하면 아래 기능을 모두 클릭해 체험할 수 있습니다.
- **오늘의 모각코**: 체크인(오늘 할 일 등록), 선택 회고 작성, 이모지 리액션(🔥👏🎉🚀💡), 상단 **실시간 시뮬** 버튼으로 Durable Object WebSocket 이벤트 체험
- **리더보드**: 주간 / 월간 / 전체 누적 순위 및 출석률
- **내 잔디 (프로필)**: 16주 GitHub 스타일 출석 히트맵, 연속 스트릭, 9종 마일스톤 배지, 과거 작업 아카이브
- **운영자 콘솔**: 초대 코드 재발급/가입 토글, 휴강 처리 및 임시 보강 세션 추가, 출석 수동 보정
- **로그인 화면**: 우측 상단 로그아웃 버튼 클릭 후 초대 코드(`VIBE2026`) 신규 가입 또는 기존 멤버 빠른 체험 가능
