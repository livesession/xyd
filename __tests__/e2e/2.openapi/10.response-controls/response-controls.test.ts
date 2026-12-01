import { test, expect, Page } from '@playwright/test';

import { createXydServer, createXydBunServer, XydServer } from '../../utils/xyd-server';

// `atlas.responses.statuses: "dropdown"`: a response's statuses are picked in
// a dropdown in its code's header, before its content types, instead of a row
// of tabs above it. `atlas.contentTypes: { min: 2 }`: a content-type switch
// shows only with at least two types to pick from — a response's tabs in the
// examples, and the definitions' content-type select. Run on BOTH engines.
const ENGINES: { name: string; make: (dir: string) => Promise<XydServer> }[] = [
    { name: 'bun', make: (dir) => createXydBunServer(dir) },
    { name: 'vite', make: (dir) => createXydServer(dir) },
];

for (const engine of ENGINES) {
    test.describe(`openapi — response controls (${engine.name} engine)`, () => {
        test.describe.configure({ mode: 'serial' });

        let server: XydServer;

        test.beforeAll(async ({ browser }) => {
            server = await engine.make(__dirname);

            // a cold dev server may optimize its dependencies on the first visits
            const page = await browser.newPage();
            for (const path of ['/', '/getReport', '/createReport']) {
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

        const samples = (page: Page) => page.locator('atlas-apiref-samples').first();
        const panel = (page: Page, description: string) =>
            samples(page).locator('xyd-codetabs').filter({
                has: page.locator('[part="description-item"]', { hasText: description }),
            });
        const header = (page: Page, description: string) => panel(page, description).locator('xyd-codetabs-languages');
        const statusTrigger = (page: Page) => header(page, 'Example response').locator('[part="code-select-trigger"]');

        test("a response's status is a dropdown in its code's header, before its content types", async ({ page }) => {
            await goto(page, '/getReport');

            // no row of status tabs above the response
            await expect(samples(page).locator('atlas-sample-buttons')).toHaveCount(0);

            const trigger = statusTrigger(page);
            await expect(trigger).toHaveText('200');
            await expect(trigger).toHaveAttribute('aria-label', 'Response status');

            // 200 answers in two content types: the switch shows, after the status
            const types = header(page, 'Example response').locator('[part="language-trigger"]');
            await expect(types).toHaveText(['application/json', 'text/csv']);
            const status = (await trigger.boundingBox())!;
            const firstType = (await types.first().boundingBox())!;
            expect(status.x + status.width).toBeLessThanOrEqual(firstType.x);
            await expect(panel(page, 'Example response')).toContainText('rep_1');

            // another status: its code, and its one content type has no switch
            await trigger.click();
            const items = page.locator('[part="code-select-item"]');
            await expect(items).toHaveText(['200', '404']);
            await items.filter({ hasText: '404' }).click();
            await expect(trigger).toHaveText('404');
            await expect(panel(page, 'Example response')).toContainText('report_not_found');
            await expect(header(page, 'Example response').locator('[part="language-trigger"]')).toHaveCount(0);

            // the request's languages are no content types: their tabs stay
            await expect(header(page, 'Example request').locator('[part="language-trigger"]')).not.toHaveCount(0);
        });

        test('a response with one content type per status shows no content-type switch at all', async ({ page }) => {
            await goto(page, '/createReport');

            await expect(statusTrigger(page)).toHaveText('201');
            await expect(header(page, 'Example response').locator('[part="language-trigger"]')).toHaveCount(0);
            await expect(header(page, 'Example response').locator('[part="language-select-trigger"]')).toHaveCount(0);
        });

        test("the definitions' content-type select shows only with two types to pick from", async ({ page }) => {
            // the bun engine draws the definitions' status and content-type
            // selects for an API with SDK languages only
            test.skip(engine.name === 'bun', 'no variant selects without SDK languages on the bun engine');

            const definitionSelects = (title: string) =>
                page.locator('atlas-apiref-definitions [part="header"]')
                    .filter({ has: page.locator('h3', { hasText: title }) })
                    .locator('[part="controls"] select');

            await goto(page, '/createReport');
            // the request body: one content type, no select
            await expect(definitionSelects('Request body')).toHaveCount(0);
            // the responses: the status select alone
            await expect(definitionSelects('Response')).toHaveCount(1);

            await goto(page, '/getReport');
            // 200 answers in two content types: the status and the content type
            await expect(definitionSelects('Response')).toHaveCount(2);
        });
    });
}
