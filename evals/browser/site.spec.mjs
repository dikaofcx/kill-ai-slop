import { expect, test } from '@playwright/test';

const enabled = process.env.EVAL_SITE_CHECKS === '1';
const prefix = (process.env.EVAL_SITE_PREFIX || '').replace(/\/+$/, '');
const homePath = `${prefix}/`;
const notFoundPath = `${prefix}/404.html`;

function skipUnlessProductSite() {
  test.skip(!enabled, 'Set EVAL_SITE_CHECKS=1 to run product-site checks against your local/staging deployment.');
}

test('homepage language toggle updates page language, title, and pressed state', async ({ page }) => {
  skipUnlessProductSite();
  const response = await page.goto(homePath, { waitUntil: 'domcontentloaded' });
  expect(response?.ok()).toBeTruthy();
  await expect(page.locator('html')).toHaveAttribute('lang', 'id');
  await page.getByRole('button', { name: 'EN', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page).toHaveTitle(/Give coding agents a reason/);
  await expect(page.getByRole('button', { name: 'EN', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.footer-meta code').first()).toHaveText('0.2.0');
  await expect(page.getByRole('link', { name: 'v0.2.0 release notes' })).toHaveAttribute('href', 'https://github.com/dikaofcx/kill-ai-slop/blob/main/CHANGELOG.md');
  await expect(page.locator('#cli')).toContainText('humanize');
  await expect(page.locator('.rule-grid li')).toHaveCount(32);
});

test('install command controls and lint demo selector produce the selected examples', async ({ page }) => {
  skipUnlessProductSite();
  await page.goto(homePath, { waitUntil: 'domcontentloaded' });
  await page.locator('#cli-agent').selectOption('codex');
  await page.locator('#shell-platform').selectOption('powershell');
  await page.locator('#install-scope').selectOption('global');
  await expect(page.locator('#install-command')).toContainText('Set-Location kill-ai-slop');
  await expect(page.locator('#install-command')).toContainText('init --agent codex --global --dry-run');

  await page.locator('#demo-rule').selectOption('buzzword-copy');
  await expect(page.locator('#demo-source')).toContainText('Elevate your workflow');
  await expect(page.locator('#demo-finding')).toContainText('buzzword-copy');
});

test('mobile menu remains keyboard-operable and Escape returns focus to its summary', async ({ page }) => {
  skipUnlessProductSite();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(homePath, { waitUntil: 'domcontentloaded' });
  const menu = page.locator('.mobile-menu');
  const summary = menu.locator('summary');
  await summary.focus();
  await page.keyboard.press('Enter');
  await expect(menu).toHaveJSProperty('open', true);
  await page.keyboard.press('Escape');
  await expect(menu).toHaveJSProperty('open', false);
  await expect(summary).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(menu).toHaveJSProperty('open', true);
  await menu.locator('a[href="#why"]').click();
  await expect(menu).toHaveJSProperty('open', false);
});

test('homepage and 404 page fit narrow viewports and expose release navigation', async ({ page }) => {
  skipUnlessProductSite();
  for (const width of [320, 360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const home = await page.goto(homePath, { waitUntil: 'domcontentloaded' });
    expect(home?.ok(), `Homepage failed at ${width}px`).toBeTruthy();
    const homeWidths = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth);
    expect(homeWidths, `Homepage overflows by ${homeWidths}px at ${width}px`).toBeLessThanOrEqual(1);

    const missing = await page.goto(notFoundPath, { waitUntil: 'domcontentloaded' });
    expect(missing?.ok(), `404 route failed at ${width}px`).toBeTruthy();
    await expect(page.getByRole('heading', { name: '404' })).toBeVisible();
    await expect(page.getByRole('link', { name: /v0\.2\.0 release notes/i })).toHaveAttribute('href', 'https://github.com/dikaofcx/kill-ai-slop/blob/main/CHANGELOG.md');
    const notFoundWidths = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth);
    expect(notFoundWidths, `404 page overflows by ${notFoundWidths}px at ${width}px`).toBeLessThanOrEqual(1);
  }
});
