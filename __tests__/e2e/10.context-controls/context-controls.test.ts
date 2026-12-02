import { test, expect, Page } from '@playwright/test';

import { createXydServer, createXydBunServer, XydServer } from '../utils/xyd-server';

// Page context controls: contextual page actions (copy, ChatGPT/Claude,
// view markdown, MCP), explicit dropdown grouping, a content-version
// switcher, and custom {import, props} components — global via
// components.contextControls, per page via frontmatter or the sidebar entry
// (page-level REPLACES global), at header / toc-top / toc-bottom slots.
// Run on BOTH engines.
const ENGINES: { name: string; make: (dir: string) => Promise<XydServer> }[] = [
    { name: 'bun', make: (dir) => createXydBunServer(dir) },
    { name: 'vite', make: (dir) => createXydServer(dir) },
];

for (const engine of ENGINES) {
    test.describe(`context controls (${engine.name} engine)`, () => {
        test.describe.configure({ mode: 'serial' });
        test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

        let server: XydServer;

        test.beforeAll(async () => {
            server = await engine.make(__dirname);
        });

        test.afterAll(async () => {
            await server?.stop();
        });

        async function goto(page: Page, path: string) {
            await page.goto(server.getUrl(path));
            await page.waitForLoadState('networkidle');
        }

        const slot = (page: Page, appearance: string) =>
            page.locator(`[part="context-controls"][data-appearance="${appearance}"]:visible`).first();

        test('global copy control renders in the header slot; click copies the raw markdown', async ({ page }) => {
            await goto(page, '/docs/plain');

            const header = slot(page, 'header');
            await expect(header).toBeVisible();
            const button = header.locator('button', { hasText: 'Copy page' }).first();
            await expect(button).toBeVisible();
            await button.click();

            const copied = await page.evaluate(() => navigator.clipboard.readText());
            expect(copied).toContain('plain-page-marker');
            expect(copied).toContain('# Plain');
        });

        test('page-level declaration REPLACES global: content-version at toc-top, no header copy', async ({ page }) => {
            await goto(page, '/docs/angular/logs');

            await expect(page.locator('[part="context-controls"][data-appearance="header"]')).toHaveCount(0);

            const tocTop = slot(page, 'toc-top');
            await expect(tocTop).toBeVisible();
            // the slot sits INSIDE the toc column, before the toc list
            await expect(page.locator('[part="page-article-nav"] [part="context-controls"][data-appearance="toc-top"]:visible').first()).toBeVisible();
            await expect(tocTop.locator('[part="context-dropdown-trigger"]')).toContainText('Angular');
        });

        test('content-version dropdown lists variants and navigates; the check follows', async ({ page }) => {
            await goto(page, '/docs/angular/logs');

            const trigger = slot(page, 'toc-top').locator('[part="context-dropdown-trigger"]');
            await trigger.click();
            const items = page.locator('[part="context-dropdown-item"]');
            await expect(items).toHaveCount(2);
            await expect(items.filter({ hasText: 'Angular' }).first()).toHaveAttribute('aria-selected', 'true');

            await items.filter({ hasText: 'Bun' }).first().click();
            await page.waitForURL('**/docs/bun/logs');
            await expect(page.locator('h1').first()).toHaveText('Bun Logs');

            await slot(page, 'toc-top').locator('[part="context-dropdown-trigger"]').click();
            await expect(page.locator('[part="context-dropdown-item"]').filter({ hasText: 'Bun' }).first())
                .toHaveAttribute('aria-selected', 'true');
        });

        test('sidebar-entry dropdown group: 4 action rows with the right targets', async ({ page }) => {
            await goto(page, '/docs/actions');

            const header = slot(page, 'header');
            await header.locator('[part="context-dropdown-trigger"]').click();

            const items = page.locator('[part="context-dropdown-item"]');
            await expect(items).toHaveCount(4);
            await expect(items.filter({ hasText: 'Copy page' }).first()).toBeVisible();
            await expect(items.filter({ hasText: 'Open in ChatGPT' }).first())
                .toHaveAttribute('href', /chatgpt\.com/);
            await expect(items.filter({ hasText: 'Open in Claude' }).first())
                .toHaveAttribute('href', /claude\.ai/);
            await expect(items.filter({ hasText: 'View as Markdown' }).first())
                .toHaveAttribute('href', '/docs/actions.md');
            await page.keyboard.press('Escape');
        });

        test('the dropdown shows row icons and dismisses on outside click and Escape', async ({ page }) => {
            await goto(page, '/docs/actions');

            const trigger = slot(page, 'header').locator('[part="context-dropdown-trigger"]');
            await trigger.click();
            // icons are pre-resolved in the framework layer (xyd-ui's bundled
            // Icon context can't resolve string names)
            expect(await page.locator('[part="context-dropdown-item-icon"] svg').count()).toBe(4);

            // outside click closes (regression: an always-matching CSS
            // animation wedged Radix Presence, keeping the menu mounted)
            await page.locator('h1').first().click({ position: { x: 5, y: 5 } });
            await expect(page.locator('[part="context-dropdown-item"]')).toHaveCount(0);

            await trigger.click();
            await expect(page.locator('[part="context-dropdown-item"]')).toHaveCount(4);
            await page.keyboard.press('Escape');
            await expect(page.locator('[part="context-dropdown-item"]')).toHaveCount(0);
        });

        test('sidebar-entry mcp control renders at toc-bottom and copies the server URL', async ({ page }) => {
            await goto(page, '/docs/actions');

            const tocBottom = page.locator('[part="page-article-nav"] [part="context-controls"][data-appearance="toc-bottom"]:visible').first();
            await expect(tocBottom).toBeVisible();
            await tocBottom.locator('button', { hasText: 'Copy MCP server URL' }).first().click();
            expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('https://mcp.example.dev/sse');
        });

        test('custom {import, props} control renders the project component', async ({ page }) => {
            await goto(page, '/docs/custom');

            const custom = page.locator('[data-testid="custom-control"]:visible').first();
            await expect(custom).toBeVisible();
            await expect(custom).toHaveText('Hello context-controls');
        });

        test('same-URL content swap: the query param swaps content in place', async ({ page }) => {
            await goto(page, '/docs/logs');
            await expect(page.locator('main, body').first()).toContainText('swap-default-marker');

            const trigger = page.locator('[part="page-article-nav"] [part="context-dropdown-trigger"]:visible').first();
            await expect(trigger).toContainText('Default');
            await trigger.click();
            await page.locator('[part="context-dropdown-item"]').filter({ hasText: 'Bun' }).first().click();

            // SAME pathname, configurable param set, content swapped
            await page.waitForURL('**/docs/logs?runtime=bun');
            await expect(page.locator('h1').first()).toHaveText('Logs — Bun');
            await expect(page.locator('main, body').first()).toContainText('swap-bun-marker');

            // back to default drops the param and restores the host content
            await page.locator('[part="page-article-nav"] [part="context-dropdown-trigger"]:visible').first().click();
            await page.locator('[part="context-dropdown-item"]').filter({ hasText: 'Default' }).first().click();
            await page.waitForURL(url => url.pathname.endsWith('/docs/logs') && !url.searchParams.has('runtime'));
            await expect(page.locator('main, body').first()).toContainText('swap-default-marker');
        });

        test('same-URL content swap: deep links render the variant immediately', async ({ page }) => {
            await goto(page, '/docs/logs?runtime=bun');
            await expect(page.locator('h1').first()).toHaveText('Logs — Bun');
            await expect(page.locator('main, body').first()).toContainText('swap-bun-marker');
        });

        test('the raw markdown behind view-markdown is actually served', async ({ page }) => {
            const res = await page.request.get(server.getUrl('/docs/actions.md'));
            expect(res.ok()).toBe(true);
            expect(await res.text()).toContain('actions-page-marker');
        });

        // ── split button, MCP clients, install panel ────────────────────────

        test('a split dropdown: the first action on the button, every row behind the chevron', async ({ page }) => {
            await goto(page, '/docs/toolkit');

            const header = slot(page, 'header');
            const primary = header.locator('[part="context-dropdown-primary"]');
            await expect(primary).toHaveText(/Copy page/);
            await primary.click();
            expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('toolkit-page-marker');

            await header.locator('[part="context-dropdown-trigger"][data-split="true"]').click();
            const items = page.locator('[part="context-dropdown-item"]');
            await expect(items).toHaveCount(7);
            await expect(items.nth(0)).toContainText('Copy page');

            // view-markdown, ChatGPT and Claude read the page's .md twin, in a new tab
            await expect(items.filter({ hasText: 'View as Markdown' })).toHaveAttribute('href', '/docs/toolkit.md');
            const chatgpt = items.filter({ hasText: 'Open in ChatGPT' });
            await expect(chatgpt).toHaveAttribute('target', '_blank');
            expect(decodeURIComponent((await chatgpt.getAttribute('href'))!)).toContain('/docs/toolkit.md');
            await expect(chatgpt.locator('[part="agent-icon"][data-agent="openai"]')).toHaveCount(1);

            // Cursor and VS Code: install deep links for the page's MCP server, opened in place
            const cursor = items.filter({ hasText: 'Connect to Cursor' });
            const cursorHref = (await cursor.getAttribute('href'))!;
            expect(cursorHref.startsWith('cursor://anysphere.cursor-deeplink/mcp/install?name=acme&config=')).toBe(true);
            const config = decodeURIComponent(cursorHref.split('config=')[1]);
            expect(JSON.parse(Buffer.from(config, 'base64').toString('utf8'))).toEqual({ url: 'https://mcp.example.dev/mcp' });
            expect(await cursor.getAttribute('target')).toBeNull();
            await expect(cursor.locator('[part="agent-icon"][data-agent="cursor"]')).toHaveCount(1);

            const vscode = items.filter({ hasText: 'Connect to VS Code' });
            const vscodeHref = (await vscode.getAttribute('href'))!;
            expect(vscodeHref.startsWith('vscode:mcp/install?')).toBe(true);
            expect(JSON.parse(decodeURIComponent(vscodeHref.slice('vscode:mcp/install?'.length)))).toEqual({
                name: 'acme', type: 'http', url: 'https://mcp.example.dev/mcp',
            });

            // the MCP row copies the URL
            await items.filter({ hasText: 'Copy MCP server URL' }).click();
            expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('https://mcp.example.dev/mcp');
        });

        test('an install panel: the intro, a tab per client with its icon, the code to copy', async ({ page }) => {
            await goto(page, '/docs/toolkit');

            await slot(page, 'header').locator('[part="context-install-trigger"]', { hasText: 'Install AI toolkit' }).click();
            const panel = page.locator('[part="context-install-content"]');
            await expect(panel).toBeVisible();
            await expect(panel.locator('[part="context-install-description"]')).toContainText('Connect your agent to these docs.');
            await expect(panel.locator('[part="context-install-link"]')).toHaveAttribute('href', 'https://example.dev/ai');

            const tabs = panel.getByRole('tab');
            await expect(tabs).toHaveText(['Claude Code', 'Codex', 'Acme CLI']);
            await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'true');
            await expect(tabs.nth(0).locator('[part="agent-icon"][data-agent="claude"]')).toHaveCount(1);
            await expect(tabs.nth(1).locator('[part="agent-icon"][data-agent="codex"]')).toHaveCount(1);

            const code = panel.locator('[part="context-install-code"]');
            await expect(code).toContainText('claude plugin install acme@acme');
            await expect(panel.locator('[part="context-install-line"]')).toHaveCount(2);

            // a click and the arrow keys move between the tabs
            await tabs.nth(1).click();
            await expect(code).toHaveText('codex plugin add acme@acme');
            await tabs.nth(1).press('ArrowRight');
            await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true');
            await expect(tabs.nth(2)).toBeFocused();
            await expect(code).toHaveText('acme init');

            await panel.locator('[part="context-install-copy"]').click();
            expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('acme init');
            await expect(panel.locator('[part="context-install-copy"]')).toHaveAttribute('data-copied', 'true');

            await page.keyboard.press('Escape');
            await expect(panel).toHaveCount(0);
        });

        // ── content pages: the title's line ─────────────────────────────────

        const contentTitle = (page: Page) => page.locator('xyd-content-decorator > h1').first();

        test("a content page that opens with its h1: the header controls on that h1's line, at its end", async ({ page }) => {
            await page.setViewportSize({ width: 1440, height: 900 });
            await goto(page, '/docs/toolkit');

            const header = slot(page, 'header');
            await expect(header.locator('[part="context-install-trigger"]')).toBeVisible();
            await expect(contentTitle(page)).toHaveText('Toolkit');

            const title = (await contentTitle(page).boundingBox())!;
            const box = (await header.boundingBox())!;
            // the same line: the boxes overlap vertically, the controls after the title
            expect(box.y).toBeLessThan(title.y + title.height);
            expect(box.y + box.height).toBeGreaterThan(title.y);
            expect(box.x).toBeGreaterThan(title.x + title.width - 1);
            // centred on the title's line
            expect(Math.abs((box.y + box.height / 2) - (title.y + title.height / 2))).toBeLessThan(2);
            // at the end of the content's column
            const content = (await page.locator('xyd-content-decorator').first().boundingBox())!;
            expect(Math.abs((box.x + box.width) - (content.x + content.width))).toBeLessThan(2);
            // what follows the title starts below both
            const next = (await page.getByText('toolkit-page-marker').boundingBox())!;
            expect(next.y).toBeGreaterThanOrEqual(Math.max(title.y + title.height, box.y + box.height) - 1);
        });

        test('a narrow content page: the title drops below the header controls, whole', async ({ page }) => {
            await page.setViewportSize({ width: 390, height: 844 });
            await goto(page, '/docs/toolkit');

            const header = slot(page, 'header');
            await expect(header.locator('[part="context-install-trigger"]')).toBeVisible();
            const title = (await contentTitle(page).boundingBox())!;
            const box = (await header.boundingBox())!;
            expect(title.y).toBeGreaterThanOrEqual(box.y + box.height - 1);
            expect(box.x + box.width).toBeLessThanOrEqual(390 + 1);
            expect(title.x + title.width).toBeLessThanOrEqual(390 + 1);
        });

        test('a content page that opens with no h1: the header controls stay above its content', async ({ page }) => {
            await goto(page, '/docs/untitled');

            const header = slot(page, 'header');
            await expect(header.locator('button', { hasText: 'Copy page' })).toBeVisible();
            const box = (await header.boundingBox())!;
            const first = (await page.getByText('untitled-page-marker').boundingBox())!;
            expect(first.y).toBeGreaterThanOrEqual(box.y + box.height - 1);
        });

        // ── API reference pages ─────────────────────────────────────────────

        // an operation's page is at <route>/<operationId>
        const OPERATION = '/docs/api/listWidgets';

        test("an API reference page: the header controls on the title's line, at its end", async ({ page }) => {
            await goto(page, OPERATION);

            const row = page.locator('[part="title-row"]:visible').first();
            await expect(row.locator('h1')).toHaveText('List widgets');
            const controls = row.locator('[part="context-controls"][data-appearance="header"][data-placement="title"]');
            await expect(controls.locator('button', { hasText: 'Copy page' })).toBeVisible();
            // not above the content any more
            await expect(page.locator('[part="context-controls"][data-appearance="header"]:not([data-placement="title"])')).toHaveCount(0);

            // on the same line: the controls' box overlaps the title's vertically, to its right
            const title = await row.locator('h1').boundingBox();
            const box = await controls.boundingBox();
            expect(box!.x).toBeGreaterThan(title!.x + title!.width - 1);
            expect(box!.y).toBeLessThan(title!.y + title!.height);
            expect(box!.y + box!.height).toBeGreaterThan(title!.y);

            // "Copy page" copies the operation as markdown
            await controls.locator('button', { hasText: 'Copy page' }).click();
            const copied = await page.evaluate(() => navigator.clipboard.readText());
            expect(copied).toContain('# List widgets');
            expect(copied).toContain('GET https://api.example.com/widgets');
        });

        test("an API reference page's .md twin holds the operation, and no path of the build machine", async ({ page }) => {
            const res = await page.request.get(server.getUrl(`${OPERATION}.md`));
            expect(res.ok()).toBe(true);
            const md = await res.text();
            expect(md).toContain('openapi: ~/openapi.yaml#GET /widgets');
            expect(md).toContain('\n# List widgets\n');
            expect(md).toContain('```http\nGET https://api.example.com/widgets\n```');
            expect(md).toContain('- `limit` (integer, default: `20`): The page size.');
            expect(md).not.toContain(__dirname);
        });
    });
}
