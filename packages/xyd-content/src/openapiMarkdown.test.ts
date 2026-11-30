import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { openapiPageMarkdown } from './openapiMarkdown';
import { withGeneratedBody } from './generatedBody';

// The `.md` twin of a generated API reference page: the operation its
// frontmatter names (`openapi: ~/<source>#<METHOD path>`), converted the way
// the page converts it and written out as markdown.
const WIDGETS = `openapi: 3.0.3
info: {title: Widgets, version: 1.0.0}
servers:
  - url: https://api.example.com
paths:
  /widgets:
    get:
      operationId: listWidgets
      summary: List widgets
      description: Returns a page of widgets, newest first.
      security:
        - oauth2: [widgets:read]
      parameters:
        - name: limit
          in: query
          description: The page size.
          schema: {type: integer, default: 20}
      responses:
        '200':
          description: A page of widgets.
          content:
            application/json:
              schema:
                type: object
                properties:
                  data:
                    type: array
                    description: The widgets.
                    items: {$ref: '#/components/schemas/Widget'}
components:
  securitySchemes:
    oauth2:
      type: oauth2
      flows:
        authorizationCode:
          authorizationUrl: https://example.com/authorize
          tokenUrl: https://example.com/token
          scopes: {widgets:read: Read widgets}
  schemas:
    Widget:
      type: object
      required: [id]
      properties:
        id: {type: string, description: The widget's id.}
        name: {type: string, description: Its name.}
`;

describe('openapiPageMarkdown', () => {
    let dir: string;

    beforeAll(() => {
        dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'openapi-markdown-')));
        fs.mkdirSync(path.join(dir, 'reference'));
        fs.writeFileSync(path.join(dir, 'openapi.yaml'), WIDGETS);
    });

    afterAll(() => {
        fs.rmSync(dir, { recursive: true, force: true });
    });

    it('writes the operation: title, request line, description, scopes, sections, samples', async () => {
        const md = await openapiPageMarkdown('~/openapi.yaml#GET /widgets', {}, { cwd: dir, pageDir: path.join(dir, 'reference') });

        expect(md.startsWith('# List widgets\n\n```http\nGET https://api.example.com/widgets\n```\n\n')).toBe(true);
        expect(md).toContain('\nReturns a page of widgets, newest first.\n');
        expect(md).toContain('Required scopes: `widgets:read`');
        expect(md).toContain('## Query parameters');
        expect(md).toContain('- `limit` (integer, default: `20`): The page size.');
        // a response is a `##` section with a `###` per variant (status / content type),
        // an array's items named and their fields nested
        expect(md).toMatch(/## Response\n\n### 200\n\nA page of widgets\.\n\n- `data` \(array of [^)]*\): The widgets\./);
        expect(md).toContain("\n  - `id` (string, required): The widget's id.");
        expect(md).toContain('\n  - `name` (string): Its name.');
        // the samples: the request in a shell block
        expect(md).toMatch(/```(bash|shell|sh)\ncurl/);
        // nothing of the build machine
        expect(md).not.toContain(dir);
    });

    it('is empty for a region the document lacks, or no source', async () => {
        expect(await openapiPageMarkdown('~/openapi.yaml#GET /nothing-here', {}, { cwd: dir })).toBe('');
        expect(await openapiPageMarkdown('', {}, { cwd: dir })).toBe('');
        expect(await openapiPageMarkdown({ nope: 1 }, {}, { cwd: dir })).toBe('');
    });

    it('reads the object form', async () => {
        const md = await openapiPageMarkdown({ path: '~/openapi.yaml#GET /widgets' }, {}, { cwd: dir });
        expect(md.startsWith('# List widgets\n')).toBe(true);
    });

    it("the page's raw markdown gets the operation after its frontmatter; other pages stay as they are", async () => {
        const page = path.join(dir, 'reference', 'widgets.md');
        // a source relative to the page's directory (`~/` is the working directory's)
        const stub = '---\ntitle: List widgets\nopenapi: ../openapi.yaml#GET /widgets\n---\n';

        const twin = await withGeneratedBody(stub, page, {} as any);
        expect(twin.startsWith(`${stub.trimEnd()}\n\n# List widgets\n`)).toBe(true);

        const plain = '---\ntitle: Plain\n---\n\n# Plain\n';
        expect(await withGeneratedBody(plain, page, {} as any)).toBe(plain);
        // a source that cannot be read: the page as it is
        const missing = '---\nopenapi: ../missing.yaml#GET /widgets\n---\n';
        expect(await withGeneratedBody(missing, page, {} as any)).toBe(missing);
    });
});
