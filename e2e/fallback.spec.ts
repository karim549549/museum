import { expect, test } from '@playwright/test';

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('shows the grid and never downloads the 3D code', async ({ page }) => {
    const js: string[] = [];
    page.on('response', (r) => {
      if (r.url().endsWith('.js')) js.push(r.url());
    });
    await page.goto('/');
    await expect(page.locator('.grid .card')).toHaveCount(6);
    await page.waitForTimeout(1500);
    await expect(page.locator('canvas')).toHaveCount(0);
    const bodies = await Promise.all(js.map((u) => page.request.get(u).then((r) => r.text())));
    expect(bodies.some((b) => b.includes('WebGLRenderer'))).toBe(false);
    await page.screenshot({ path: `e2e/screenshots/${test.info().project.name}-grid.png` });
  });
});

test.describe('no JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('lists every catalog with a link', async ({ page }) => {
    await page.goto('/');
    const links = page.getByRole('link', { name: /view full catalog/i });
    await expect(links).toHaveCount(6);
    await expect(page.locator('.loader')).toBeHidden();
  });
});
