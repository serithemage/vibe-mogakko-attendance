# ADR-0002: GitHub OAuth + 초대 코드 기반 경량 자체 인증 채택

- **상태**: 채택 (Accepted)
- **날짜**: 2026-12-31
- **결정자**: 바이브 모각코 운영자

---

## 1. 컨텍스트 (Context)

바이브 모각코 출석 체크 앱은 개발자 모임 특성상 **GitHub 인증**을 사용하며, 최대 20명 규모의 모임 멤버만 접근할 수 있어야 합니다. 또한 **비용 0원, 유지보수 최소화, Cloudflare Workers(Edge 런타임) 네이티브 호환**이 핵심 목표입니다.

---

## 2. 결정 (Decision)

외부 인증 SaaS(Clerk, Auth0, Supabase Auth 등)나 무거운 Node.js 전용 인증 프레임워크 대신, **Hono 기반 경량 GitHub OAuth 2.0 + 서명된 HttpOnly JWT 쿠키 세션 + 초대 코드 검증** 방식을 채택합니다.

1. **GitHub OAuth 2.0 흐름**:
   - 표준 Authorization Code Flow를 Hono 라우트(`/api/auth/github`, `/api/auth/github/callback`)로 직접 구현합니다(필요 시 경량 Web Crypto / `arctic` 활용).
   - OAuth `state` 파라미터를 짧은 만료 시간의 HttpOnly 쿠키로 검증하여 CSRF를 방지합니다.
2. **초대 코드 기반 접근 제어**:
   - 신규 가입 시에만 초대 코드(`app_settings.invite_code`)를 검증합니다.
   - 이미 `users` 테이블에 등록된 `github_id`는 초대 코드 없이 바로 로그인됩니다.
3. **세션 관리**:
   - 로그인 성공 시 `JWT_SECRET`으로 서명한 **HttpOnly, Secure, SameSite=Lax** 쿠키를 발급합니다(유효기간 30일).
   - 별도 세션 저장소 조회 없이 Workers 및 Durable Object WebSocket 핸드셰이크에서 즉시 인증을 검증할 수 있습니다.
4. **운영자 권한 부여**:
   - Cloudflare Workers 환경변수(`ADMIN_GITHUB_IDS` 또는 `ADMIN_GITHUB_USERNAMES`)에 지정된 계정은 로그인 시 자동으로 `admin` 권한이 부여됩니다.

---

## 3. 고려한 대안 (Considered Alternatives)

### 대안 A: 외부 인증 SaaS (Clerk, Auth0 등)
- **장점**: UI 컴포넌트와 세션 관리가 기본 제공됨.
- **기각 사유**: GitHub 단일 로그인만 필요한 20명 규모 앱에 외부 계정·키·웹훅 동기화 관리 포인트가 불필요하게 늘어남.

### 대안 B: Auth.js (NextAuth)
- **장점**: 다양한 OAuth 프로바이더를 플러그인으로 지원.
- **기각 사유**: Next.js 생태계 중심이며, Hono + Cloudflare Workers 조합에서는 표준 OAuth 2.0 + JWT 쿠키 구현이 코드량(약 100줄 내외)과 런타임 안정성 면에서 훨씬 단순함.

### 대안 C: 운영자 수동 승인 방식 / GitHub Organization 제한
- **기각 사유**:
  - 운영자 수동 승인은 모임 직전(19:55)에 들어온 신규 멤버가 즉시 체크인하지 못하는 마찰을 유발함.
  - GitHub Organization 제한은 별도 Org 초대 절차가 필요함.
  - 초대 코드 방식은 모임 채널(구글 밋/단톡방)에 링크 하나만 공유하면 즉시 자동 가입되어 운영 부담이 가장 적음.

---

## 4. 결과 및 트레이드오프 (Consequences)

### 긍정적 결과
- **외부 의존성 0**: GitHub OAuth App 설정 1개만으로 인증 완료, 비용 0원.
- **Edge 런타임 완벽 호환**: Web Crypto API 기반 JWT 검증으로 Cloudflare Workers와 Durable Object WebSocket 인증 모두 추가 DB 조회 없이 즉시 처리 가능.
- **운영 편의성**: 환경변수만으로 운영자를 지정하고, 초대 코드 유출 시 `/admin`에서 원클릭으로 재발급 가능.

### 부정적 결과 및 완화 방안
- **Stateless JWT는 즉시 강제 로그아웃이 어려움**:
  - *완화*: 20명 신뢰 기반 소규모 모임이므로 30일 만료 HttpOnly 쿠키로 충분하며, 필요 시 `users` 테이블에 `is_active` 플래그를 두어 주요 쓰기 API에서 차단할 수 있습니다.
