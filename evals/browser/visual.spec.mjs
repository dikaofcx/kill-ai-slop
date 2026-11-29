import { expect, test } from '@playwright/test';
import { parseViewports } from './viewports.mjs';

const route = process.env.EVAL_PATH || '/';
const viewports = parseViewports(process.env.EVAL_VIEWPORTS);

for (const viewport of viewports) {
  test(`${viewport.name}: loads without horizontal page overflow`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
    expect(response?.ok(), `Expected ${route} to return a successful response`).toBeTruthy();
    await page.evaluate(async () => {
      await document.fonts.ready;
      return true;
    });
    await expect(page.locator('body')).toBeVisible();

    const widths = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    }));
    expect(widths.content, `Document width ${widths.content}px exceeds viewport ${widths.viewport}px`).toBeLessThanOrEqual(widths.viewport + 1);

    await page.screenshot({
      path: test.info().outputPath(`${viewport.name}.png`),
      fullPage: true,
      animations: 'disabled',
    });
  });
}
