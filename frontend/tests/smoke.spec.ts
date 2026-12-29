import { expect, test } from '@playwright/test';

test('시세·주말·수급을 읽고 화면 너비를 유지한다', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/');
  await expect(page.getByRole('heading', { name: '시장 현황' })).toBeVisible();
  await expect(page.getByRole('region', { name: '주요 지표' }).getByText('장중 · 지연', { exact: true })).toBeVisible();
  await expect(page.getByRole('img', { name: '삼성전자 가격 차트' })).toBeVisible();
  await page.getByRole('button', { name: /SK하이닉스/ }).click();
  await expect(page.getByRole('img', { name: 'SK하이닉스 가격 차트' })).toBeVisible();
  await page.getByRole('button', { name: /Tesla/ }).click();
  await expect(page.getByText('차트 자료 없음')).toBeVisible();

  await page.getByRole('button', { name: '주말·휴장', exact: true }).click();
  await expect(page.getByRole('img', { name: 'SOXX 공식 종가와 주말 추정 차트' })).toBeVisible();
  await expect(page.getByText('최근 추정치')).toBeVisible();
  await page.getByLabel('기준 종목').selectOption('NDX');
  await expect(page.getByText('자료 없음 · 공식 종가 또는 승인된 장외 근거가 없습니다.')).toBeVisible();

  await page.getByRole('button', { name: '투자자 수급', exact: true }).click();
  await expect(page.getByText(/잠정 · 억원/)).toBeVisible();
  await page.getByLabel('수급 시장').selectOption('KOSDAQ');
  await expect(page.getByText('0 억원', { exact: true })).toBeVisible();
  await expect(page.getByRole('img', { name: 'KOSDAQ 투자자별 누적 순매수 차트' })).toBeVisible();
  await page.getByLabel('거래일').selectOption('2026-12-18');
  await expect(page.getByText(/확정 · 억원/)).toBeVisible();

  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(errors).toEqual([]);
});

test('새로고침 실패 시 마지막 정상값과 기준 시각을 유지한다', async ({ page }) => {
  await page.goto('/');
  const price = page.getByRole('cell', { name: '74,500 KRW', exact: true });
  await expect(price).toBeVisible();
  const snapshot = await page.locator('.snapshot').innerText();
  await page.route('**/api/market/overview', (route) => route.fulfill({ status: 503 }));
  await page.getByRole('button', { name: '새로고침' }).click();
  await expect(page.getByRole('status')).toContainText('조회 실패');
  await expect(page.locator('.snapshot')).toHaveText(snapshot);
  await expect(price).toBeVisible();
});
