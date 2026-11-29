import { expect, test } from '@playwright/test';

const route = process.env.EVAL_PATH || '/';

async function openEvidenceFixture(page) {
  const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
  expect(response?.ok(), `Expected ${route} to return a successful response`).toBeTruthy();
  const fixture = page.locator('[data-eval-a11y-fixture]');
  test.skip(!(await fixture.count()), 'Accessibility evidence probes run only on fixtures that opt in with data-eval-a11y-fixture.');
}

test('target-size evidence reports controls below 24 by 24 CSS pixels', async ({ page }) => {
  await openEvidenceFixture(page);
  const measured = await page.locator('[data-eval-target]').evaluateAll((elements) => elements
    .filter((element) => element.getClientRects().length && getComputedStyle(element).visibility !== 'hidden')
    .map((element) => {
      const rect = element.getBoundingClientRect();
      return { id: element.dataset.evalTarget, width: rect.width, height: rect.height };
    }));
  const candidates = measured.filter((item) => item.width < 24 || item.height < 24);
  console.info(`[a11y-evidence] target-size <24px candidates: ${JSON.stringify(candidates)}`);
  expect(measured.find((item) => item.id === 'minimum')).toMatchObject({ width: 24, height: 24 });
  expect(candidates.map((item) => item.id)).toEqual(['small']);
});

test('accessible-name evidence detects the unnamed control but not its named peer', async ({ page }) => {
  await openEvidenceFixture(page);
  const controls = await page.locator('[data-eval-name-check]').evaluateAll((elements) => elements.map((element) => {
    const labelledBy = element.getAttribute('aria-labelledby')?.split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent?.trim() ?? '').join(' ').trim();
    const name = element.getAttribute('aria-label')?.trim() || labelledBy ||
      [...(element.labels ?? [])].map((label) => label.textContent?.trim() ?? '').join(' ').trim() ||
      element.getAttribute('title')?.trim() || element.getAttribute('alt')?.trim() || element.innerText.trim();
    return { id: element.dataset.evalNameCheck, hasName: Boolean(name) };
  }));
  const missingNames = controls.filter((item) => !item.hasName);
  console.info(`[a11y-evidence] unnamed controls: ${JSON.stringify(missingNames)}`);
  expect(controls.find((item) => item.id === 'named')?.hasName).toBe(true);
  expect(missingNames.map((item) => item.id)).toEqual(['unnamed']);
});

test('keyboard tab traversal reaches controls and distinguishes visible from missing focus styles', async ({ page }) => {
  await openEvidenceFixture(page);
  const results = new Map();
  for (let step = 0; step < 20 && results.size < 2; step += 1) {
    await page.keyboard.press('Tab');
    const active = await page.evaluate(() => {
      const element = document.activeElement;
      const id = element?.getAttribute('data-eval-focus-check');
      if (!id) return null;
      const style = getComputedStyle(element);
      const outlineVisible = style.outlineStyle !== 'none' && Number.parseFloat(style.outlineWidth) > 0;
      const shadowVisible = style.boxShadow !== 'none';
      return { id, visible: element.matches(':focus-visible') && (outlineVisible || shadowVisible) };
    });
    if (active) results.set(active.id, active.visible);
  }
  const evidence = [...results].map(([id, visible]) => ({ id, visible }));
  console.info(`[a11y-evidence] keyboard focus: ${JSON.stringify(evidence)}`);
  expect(results.get('visible')).toBe(true);
  expect(results.get('missing')).toBe(false);
});

test('reduced-motion preference reduces the animated fixture probe to a single near-zero iteration', async ({ page }) => {
  await openEvidenceFixture(page);
  const probe = page.locator('[data-eval-motion-check]');
  const milliseconds = (value) => Number.parseFloat(value) * (value.trim().endsWith('ms') ? 1 : 1000);
  const defaultMotion = await probe.evaluate((element) => getComputedStyle(element).animationDuration);
  expect(milliseconds(defaultMotion)).toBeGreaterThan(100);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  const reduced = await probe.evaluate((element) => {
    const style = getComputedStyle(element);
    return { duration: style.animationDuration, iterations: style.animationIterationCount };
  });
  console.info(`[a11y-evidence] prefers-reduced-motion: ${JSON.stringify(reduced)}`);
  expect(milliseconds(reduced.duration)).toBeLessThanOrEqual(1);
  expect(reduced.iterations).toBe('1');
});
