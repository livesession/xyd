---
"@xyd-js/core": patch
"@xyd-js/ui": patch
"@xyd-js/framework": patch
"@xyd-js/atlas": patch
"@xyd-js/themes": patch
"@xyd-js/content": patch
"@xyd-js/documan": patch
"@xyd-js/plugin-docs": patch
---

Page actions for AI agents.

- **On the title's line.** On an API reference page (a generated `openapi`, `graphql`, `mcp` or `cli` page) the `header` context controls now sit on the title's line, at its end: the title gets a row of its own above the reference's columns, and the controls wrap under it when the row is too narrow. Other pages are unchanged.
- **A split button.** `{ "type": "dropdown", "options": { "split": true, "controls": [...] } }` puts the first row's action on the button itself ("Copy page", with a check mark after copying) and every row behind a chevron. External rows carry an arrow.
- **Connect an MCP server to Cursor or VS Code.** New actions `cursor` and `vscode` open the clients' install deep links for the page's MCP server: the URL and name of the page's `mcp` control (its new optional `name`), or their own `options: { url, name }`. The name defaults to the URL's host.
- **An install panel.** `{ "type": "install", "label": "Install AI toolkit", "options": { "description", "link": { "label", "href" }, "tabs": [...] } }` opens a panel with a short intro and one tab per client, each a code block with line numbers and a copy button. A tab is a known client (`claude-code`, `codex`, `cursor`, `vscode`, `antigravity`, `gemini`, `windsurf`, `copilot`), which brings its title and icon, or a custom one (`title`, any `icon`). The tabs are a tablist: the arrow keys, Home and End move between them.
- **Built-in agent icons.** The Claude, OpenAI, Codex, Cursor, VS Code, Antigravity, Gemini, Windsurf and Copilot marks ship with `@xyd-js/ui` (from MIT-licensed icon sets, see its `AgentIcon/NOTICE.md`). The ChatGPT, Claude, Cursor and VS Code actions show them by default, and any icon field can name one as `agent:<name>`.
- **The Markdown of an API reference page.** A generated operation or object page's `.md` twin, and the text "Copy page" copies, now carry the reference itself as Markdown: the title, the request line, the description, the required scopes, the parameters, the request body, each response and the code samples. A generated CLI page's copy text gets its command the same way its `.md` twin already did.
- **No build path in a generated page.** A generated `openapi`, `graphql` or `mcp` page names its source relative to the docs root (`openapi: ~/openapi.yaml#GET /widgets`), as a CLI page already did, so its HTML payload and `.md` twin no longer carry the build machine's directory.
- **Fix:** the copy, view-markdown, ChatGPT and Claude actions read the page's Markdown under the site's `advanced.basename`; the root page's is `index.md`.
- **Fix:** the bun engine's dev server serves the `.md` twin of a page with no file at its path (a generated reference page, a page with a `source`), as the static build already did; before, it answered 404.
