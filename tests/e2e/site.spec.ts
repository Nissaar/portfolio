import { test, expect, type Page } from '@playwright/test';

// The feed proxy only exists in the nginx container: answer it here so tests stay offline.
async function stubFeed(page: Page) {
  await page.route('**/feed.xml', (route) =>
    route.fulfill({
      contentType: 'application/rss+xml',
      body: `<rss><channel><item><title><![CDATA[Live post from the feed]]></title><link>https://blog.mgopee.page/live/</link>
        <description><![CDATA[Fetched at runtime.]]></description><pubDate>Sat, 28 Nov 2026 12:00:00 GMT</pubDate></item></channel></rss>`,
    }),
  );
}

test.beforeEach(async ({ page }) => {
  await stubFeed(page);
});

test('loads without console errors and shows every section', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/');
  await expect(page.locator('h1')).toContainText('Gopee');
  for (const id of ['about', 'projects', 'experience', 'homelab', 'certifications', 'open-source', 'skills', 'blog', 'off-duty', 'contact']) {
    await expect(page.locator(`#${id}`)).toBeAttached();
  }
  expect(errors).toEqual([]);
});

test('the terminal answers commands', async ({ page }) => {
  await page.goto('/');
  const input = page.locator('#term-cmd');
  const body = page.locator('[data-term-body]');
  await input.fill('help');
  await input.press('Enter');
  await expect(body).toContainText('available commands');
  await input.fill('ls projects');
  await input.press('Enter');
  await expect(body).toContainText('nulapess');
  await input.fill('nope');
  await input.press('Enter');
  await expect(body).toContainText('command not found: nope');
  await input.press('ArrowUp');
  await expect(input).toHaveValue('nope');
  await input.fill('clear');
  await input.press('Enter');
  await expect(body.locator('p')).toHaveCount(0);
});

test('the command palette jumps to a section', async ({ page, isMobile }) => {
  await page.goto('/');
  if (isMobile) await page.locator('[data-action="palette"]').click();
  else await page.keyboard.press('Control+k');
  const dialog = page.locator('dialog.palette');
  await expect(dialog).toBeVisible();
  await dialog.locator('input').fill('certs');
  await expect(dialog.locator('.palette-item').first()).toContainText('Certs');
  await dialog.locator('input').press('Enter');
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/#certifications$/);
});

test('project filters hide and show cards', async ({ page }) => {
  await page.goto('/');
  const cards = page.locator('[data-projects] .project');
  const total = await cards.count();
  await page.locator('[data-filter="android"]').click();
  await expect(page.locator('[data-projects] .project:visible')).toHaveCount(2);
  await page.locator('[data-filter="all"]').click();
  await expect(page.locator('[data-projects] .project:visible')).toHaveCount(total);
});

test('theme toggle switches and is remembered', async ({ page }) => {
  await page.goto('/');
  const before = await page.locator('html').getAttribute('data-theme');
  await page.locator('[data-action="theme"]').click();
  const after = await page.locator('html').getAttribute('data-theme');
  expect(after).not.toBe(before);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', after!);
});

test('latest posts refresh from the feed', async ({ page }) => {
  await page.goto('/#blog');
  await expect(page.locator('[data-posts]')).toContainText('Live post from the feed');
});

test('mobile menu opens and closes', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile only');
  await page.goto('/');
  const links = page.locator('#nav-links');
  await expect(links).toBeHidden();
  await page.locator('[data-action="menu"]').click();
  await expect(links).toBeVisible();
  await links.getByRole('link', { name: 'Contact' }).click();
  await expect(links).toBeHidden();
});

test('no horizontal scroll', async ({ page }) => {
  await page.goto('/');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('works without JavaScript', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/');
  await expect(page.locator('#projects .project').first()).toBeVisible();
  await expect(page.locator('#term-cmd')).toBeHidden();
  await ctx.close();
});
