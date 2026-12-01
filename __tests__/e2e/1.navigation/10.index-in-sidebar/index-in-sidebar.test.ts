import { test, expect, Page } from '@playwright/test';

import { createXydBunServer, XydServer } from '../../utils/xyd-server';

// A sidebar entry for the root page (`index`, here titled "Introduction")
// links to the site's root, `/`, and is the current row there — not `/index`,
// which is never the current path. The bun engine only: the vite engine's dev
// server does not start with `index` listed in `navigation.sidebar` (its React
// Router build adds an `/index` route with a loader, which pre-rendering with
// `ssr:false` refuses) — a limitation of that engine, before this fix too.
const ENGINES: { name: string; make: (dir: string) => Promise<XydServer> }[] = [
    { name: 'bun', make: (dir) => createXydBunServer(dir) },
];

for (const engine of ENGINES) {
    test.describe(`navigation — the root page in the sidebar (${engine.name} engine)`, () => {
        test.describe.configure({ mode: 'serial' });

        let server: XydServer;

        test.beforeAll(async ({ browser }) => {
            server = await engine.make(__dirname);
            const page = await browser.newPage();
            for (const path of ['/', '/guide']) {
                await goto(page, path);
            }
            await page.close();
        });

        test.afterAll(async () => {
            await server?.stop();
        });

        async function goto(page: Page, path: string) {
            await page.goto(server.getUrl(path));
            await page.waitForLoadState('networkidle');
        }

        const row = (page: Page, title: string) =>
            page.locator('aside[part="sidebar"] a[part="item-link"]', { hasText: title }).first();
        const isCurrent = (page: Page, title: string) =>
            row(page, title).locator('[part="primary-item"]');

        test('the root page\'s row links to the site\'s root and is the current row there', async ({ page }) => {
            await goto(page, '/');
            await expect(page.locator('main, body').first()).toContainText('index-page-marker');

            await expect(row(page, 'Introduction')).toHaveAttribute('href', '/');
            await expect(isCurrent(page, 'Introduction')).toHaveAttribute('data-active', 'true');
            await expect(isCurrent(page, 'Guide')).toHaveAttribute('data-active', 'false');
        });

        test('on another page the root page\'s row is a plain link back', async ({ page }) => {
            await goto(page, '/guide');
            await expect(isCurrent(page, 'Guide')).toHaveAttribute('data-active', 'true');
            await expect(isCurrent(page, 'Introduction')).toHaveAttribute('data-active', 'false');

            await row(page, 'Introduction').click();
            await page.waitForURL((url) => url.pathname === '/');
            await expect(page.locator('main, body').first()).toContainText('index-page-marker');
        });
    });
}
