import { test, expect, Page } from '@playwright/test';

import { createXydServer, createXydBunServer, XydServer } from '../../utils/xyd-server';

// `atlas.sidebar.methods: "icon"`: an operation's row shows its
// method as an arrow in a tinted square BEFORE the title (↙ a read, ↗ a write,
// × a delete), filled on the active row, instead of the badge after it. The
// method's name stays in the row's text for assistive technology. Run on BOTH
// engines.
const ENGINES: { name: string; make: (dir: string) => Promise<XydServer> }[] = [
    { name: 'bun', make: (dir) => createXydBunServer(dir) },
    { name: 'vite', make: (dir) => createXydServer(dir) },
];

const OPERATIONS = [
    { title: 'List widgets', method: 'GET', glyph: 'read' },
    { title: 'Create widget', method: 'POST', glyph: 'write' },
    { title: 'Replace widget', method: 'PUT', glyph: 'write' },
    { title: 'Update widget', method: 'PATCH', glyph: 'write' },
    { title: 'Delete widget', method: 'DELETE', glyph: 'delete' },
];

for (const engine of ENGINES) {
    test.describe(`openapi — sidebar method icons (${engine.name} engine)`, () => {
        test.describe.configure({ mode: 'serial' });

        let server: XydServer;

        test.beforeAll(async ({ browser }) => {
            server = await engine.make(__dirname);

            // a cold dev server may optimize its dependencies on the first visits
            const page = await browser.newPage();
            for (const path of ['/', '/listWidgets', '/createWidget']) {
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

        const sidebar = (page: Page) => page.locator('aside[part="sidebar"]');
        const row = (page: Page, title: string) =>
            sidebar(page).locator('a[part="item-link"]', { hasText: title }).first();
        const icon = (page: Page, title: string) => row(page, title).locator('[part="method-icon"]');
        const iconBackground = (page: Page, title: string) =>
            icon(page, title).evaluate((el) => getComputedStyle(el).backgroundColor);

        test('each operation row: its method as an icon before the title, no badge', async ({ page }) => {
            await goto(page, '/createWidget');

            for (const op of OPERATIONS) {
                const mark = icon(page, op.title);
                await expect(mark, op.title).toHaveCount(1);
                await expect(mark).toHaveAttribute('data-atlas-oas-method', op.method);
                await expect(mark).toHaveAttribute('data-glyph', op.glyph);
                await expect(mark).toHaveAttribute('title', op.method);
                // the name stays for assistive technology, out of sight
                await expect(mark.locator('[part="method-icon-label"]')).toHaveText(op.method);
                await expect(row(page, op.title).locator('xyd-badge')).toHaveCount(0);

                // before the title, close to it: the title follows the icon
                const box = (await mark.boundingBox())!;
                const title = (await row(page, op.title).locator('[part="item-title"]').boundingBox())!;
                expect(box.x + box.width).toBeLessThanOrEqual(title.x);
                expect(title.x - (box.x + box.width)).toBeLessThan(16);
            }
        });

        test("the active row's icon is filled; the others are tinted", async ({ page }) => {
            await goto(page, '/listWidgets');
            await expect(icon(page, 'List widgets')).toHaveAttribute('data-active', 'true');
            await expect(icon(page, 'Create widget')).not.toHaveAttribute('data-active', 'true');
            const activeGet = await iconBackground(page, 'List widgets');

            await goto(page, '/createWidget');
            await expect(icon(page, 'List widgets')).not.toHaveAttribute('data-active', 'true');
            const inactiveGet = await iconBackground(page, 'List widgets');

            expect(activeGet).not.toBe(inactiveGet);
            // a tint is translucent, a fill is not
            expect(inactiveGet).toMatch(/^rgba\(.*, 0\.\d+\)$/);
            expect(activeGet).toMatch(/^rgb\(/);
        });
    });
}
