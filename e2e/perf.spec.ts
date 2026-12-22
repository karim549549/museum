import { expect, test } from '@playwright/test';

// Run with PERF=1 against a build of the room (any number of works).
test.skip(!process.env.PERF, 'set PERF=1');

test('load size, frame time and texture memory', async ({ page }) => {
  const sizes = { js: 0, img: 0, glb: 0, other: 0 };
  page.on('response', async (r) => {
    const len = Number(
      r.headers()['content-length'] || (await r.body().catch(() => Buffer.alloc(0))).length,
    );
    const u = r.url();
    if (u.endsWith('.js')) sizes.js += len;
    else if (u.endsWith('.webp')) sizes.img += len;
    else if (u.endsWith('.glb')) sizes.glb += len;
    else sizes.other += len;
  });
  const t0 = Date.now();
  await page.goto('/?intro=0');
  await expect(page.locator('.loader')).toHaveCount(0, { timeout: 30_000 });
  const readyMs = Date.now() - t0;
  // walk a bit while measuring
  const frames = await page.evaluate(
    () =>
      new Promise<number[]>((r) => {
        const out: number[] = [];
        let last = performance.now();
        const t0 = last;
        const f = (t: number) => {
          out.push(t - last);
          last = t;
          if (t - t0 < 3000) requestAnimationFrame(f);
          else r(out);
        };
        requestAnimationFrame(f);
        const step = setInterval(
          () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' })),
          400,
        );
        setTimeout(() => clearInterval(step), 3000);
      }),
  );
  frames.sort((a, b) => a - b);
  const p95 = frames[Math.floor(frames.length * 0.95)];
  const median = frames[Math.floor(frames.length / 2)];
  await page.screenshot({ path: `e2e/screenshots/${test.info().project.name}-perf.png` });
  const kb = (n: number) => Math.round(n / 1024) + ' KB';
  console.log(
    `[${test.info().project.name}] ready ${readyMs} ms | median ${median.toFixed(1)} ms p95 ${p95.toFixed(1)} ms | js ${kb(sizes.js)} img ${kb(sizes.img)} glb ${kb(sizes.glb)} other ${kb(sizes.other)}`,
  );
  expect(p95).toBeLessThan(50);
});
