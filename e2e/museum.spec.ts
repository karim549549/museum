import { expect, test, type Page } from '@playwright/test';

const shot = (page: Page, name: string) =>
  page.screenshot({ path: `e2e/screenshots/${test.info().project.name}-${name}.png` });

async function enterRoom(page: Page, query = '?intro=0') {
  await page.goto('/' + query);
  await expect(page.locator('canvas')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.loader')).toHaveCount(0, { timeout: 20_000 });
}

test('room loads, walks, opens and closes a catalog', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await enterRoom(page);
  await page.waitForTimeout(800);
  await shot(page, '1-start');

  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(1500);
  await shot(page, '2-first-work');

  await page.keyboard.press('Enter');
  const panel = page.getByRole('dialog');
  await expect(panel).toBeVisible();
  const link = panel.getByRole('link', { name: /view full catalog/i });
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('href', /^https:\/\/www\.pinterest\.com\//);
  await page.waitForTimeout(1500);
  await shot(page, '3-open');

  // keyboard: next, then close with Esc; focus returns
  await page.keyboard.press('ArrowRight');
  await expect(panel).toContainText('02 /');
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0, { timeout: 3000 });

  // browser Back closes too
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('dialog')).toHaveCount(0, { timeout: 3000 });
  await expect(page).toHaveURL(/\/(\?intro=0)?$/);
  expect(errors).toEqual([]);
});

test('frame rate is reasonable', async ({ page }) => {
  await enterRoom(page);
  const fps = await page.evaluate(
    () =>
      new Promise<number>((r) => {
        let n = 0;
        const t0 = performance.now();
        const f = () => {
          n++;
          if (performance.now() - t0 < 2000) requestAnimationFrame(f);
          else r(n / 2);
        };
        requestAnimationFrame(f);
      }),
  );
  test.info().annotations.push({ type: 'fps', description: String(fps) });
  console.log(`[${test.info().project.name}] fps ${fps}`);
  expect(fps).toBeGreaterThan(20);
});

test('intro plays on first visit and ends in the room', async ({ page }) => {
  await page.goto('/?intro=1');
  await expect(page.locator('canvas')).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(2500);
  await shot(page, '0-intro');
  await expect(page.locator('.header')).not.toHaveClass(/is-hidden/, { timeout: 15_000 });
});

test('contact page renders the form', async ({ page }) => {
  await page.goto('/contact');
  await expect(page.getByRole('heading', { name: /get in touch/i })).toBeVisible();
  await expect(page.getByLabel('Email')).toBeVisible();
  await shot(page, '4-contact');
});
