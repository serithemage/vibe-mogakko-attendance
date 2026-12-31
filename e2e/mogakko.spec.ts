import { expect, test } from '@playwright/test';

test.describe('바이브 모각코 풀스택 E2E (Svelte 5 + Hono + D1 + Durable Object)', () => {
  test('운영자 로그인 → 체크인·회고 → 내 잔디/배지 → 초대 링크 2탭 실시간 WebSocket 동기화', async ({
    browser,
  }) => {
    // 1. 운영자(serithemage@gmail.com) 브라우저 컨텍스트
    const adminContext = await browser.newContext();
    const adminPage = await adminContext.newPage();

    await adminPage.goto('/');
    await expect(adminPage.getByText('바이브 모각코 출석 체크')).toBeVisible();

    // 운영자 원클릭 로컬 로그인
    await adminPage.getByRole('button', { name: /serithemage@gmail\.com/ }).click();
    await expect(adminPage.getByText('실시간 작업 피드')).toBeVisible();

    // 요일에 관계없이 E2E가 통과하도록, 오늘이 비모임일이면 운영자 콘솔에서 임시 세션 추가
    const isNonSessionDay = await adminPage.getByText('오늘은 비모임일').isVisible();
    if (isNonSessionDay) {
      await adminPage.getByRole('button', { name: '운영자' }).click();
      await expect(adminPage.getByText('운영자 콘솔')).toBeVisible();
      await adminPage.getByRole('button', { name: '임시 추가' }).click();
      await adminPage.getByRole('button', { name: '오늘의 모각코' }).click();
    }

    // 2. 운영자 체크인 (오늘 할 일 등록)
    const adminGoal = `E2E 운영자 목표 ${Date.now()}`;
    const goalTextarea = adminPage.locator('textarea').first();
    if (await goalTextarea.isVisible()) {
      await goalTextarea.fill(adminGoal);
      await adminPage.getByRole('button', { name: /체크인하고 출석하기/ }).click();
    } else {
      // 이미 체크인되어 있으면 수정
      await adminPage.getByRole('button', { name: '수정' }).first().click();
      await adminPage.locator('textarea').first().fill(adminGoal);
      await adminPage.getByRole('button', { name: '수정 저장' }).click();
    }
    await expect(adminPage.getByText(adminGoal).first()).toBeVisible();

    // 3. 선택 회고 작성
    const retroBtn = adminPage.getByRole('button', { name: '회고 작성 (선택)' });
    if (await retroBtn.isVisible()) {
      await retroBtn.click();
      await adminPage
        .getByPlaceholder(/오늘 작업한 결과나 배운 점/)
        .fill('Playwright E2E 풀스택 회고 완료!');
      await adminPage.getByRole('button', { name: '회고 저장' }).click();
      await expect(adminPage.getByText('Playwright E2E 풀스택 회고 완료!').first()).toBeVisible();
    }

    // 4. 내 잔디 (프로필)에서 잔디 히트맵 & 첫 발걸음 배지 확인
    await adminPage.getByRole('button', { name: '내 잔디' }).click();
    await expect(adminPage.getByText('출석 잔디 히트맵')).toBeVisible();
    await expect(adminPage.getByText('첫 발걸음')).toBeVisible();

    // 다시 오늘의 모각코 화면으로 이동 (실시간 WebSocket 수신 대기)
    await adminPage.getByRole('button', { name: '오늘의 모각코' }).click();

    // 5. 두 번째 브라우저 컨텍스트: 초대 링크(/?code=VIBE2026)로 신규 멤버 가입
    const memberContext = await browser.newContext();
    const memberPage = await memberContext.newPage();
    const uniqueSuffix = String(Date.now()).slice(-5);
    const memberUsername = `e2e-member-${uniqueSuffix}`;
    const memberGoal = `실시간 WebSocket 테스트 목표 ${uniqueSuffix}`;

    await memberPage.goto('/?code=VIBE2026');
    await expect(memberPage.locator('#dev-invite')).toHaveValue('VIBE2026');

    await memberPage.getByPlaceholder('GitHub 아이디').fill(memberUsername);
    await memberPage.getByPlaceholder('표시 이름').fill(`테스터${uniqueSuffix}`);
    await memberPage.getByRole('button', { name: '로컬 테스트 멤버로 입장' }).click();
    await expect(memberPage.getByText('실시간 작업 피드')).toBeVisible();

    // 6. 신규 멤버가 체크인 → 운영자 탭에 새로고침 없이 실시간 반영(Durable Object WebSocket) 확인!
    await memberPage.locator('textarea').first().fill(memberGoal);
    await memberPage.getByRole('button', { name: /체크인하고 출석하기/ }).click();
    await expect(memberPage.getByText(memberGoal).first()).toBeVisible();

    // 운영자 브라우저에서 새로고침 없이 신규 멤버의 목표가 나타나는지 검증
    await expect(adminPage.getByText(memberGoal).first()).toBeVisible({ timeout: 10_000 });

    // 7. 리더보드 페이지 정상 렌더링 확인
    await memberPage.getByRole('button', { name: '리더보드' }).click();
    await expect(memberPage.getByText('출석 리더보드')).toBeVisible();

    await adminContext.close();
    await memberContext.close();
  });
});
