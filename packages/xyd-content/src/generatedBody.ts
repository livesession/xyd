import path from "node:path";

import matter from "gray-matter";

import type { Settings } from "@xyd-js/core";

import { cliPageMarkdown, type CliSpecCache } from "./cliMarkdown";
import { openapiPageMarkdown, type OpenapiSpecCache } from "./openapiMarkdown";

/** The documents already loaded in one pass, per kind of source. */
export interface GeneratedBodyCaches {
    cli?: CliSpecCache;
    openapi?: OpenapiSpecCache;
}

/**
 * A page's raw markdown with the body a generated page renders from its
 * frontmatter. A generated CLI command page or API reference page holds only
 * its frontmatter (`cli: <source>#<command path>`, `openapi: <source>#<region>`);
 * its raw markdown — the `.md` twin, the text "Copy page" copies — gets the
 * command or the operation itself, as markdown, after it. A hand-written page
 * with such a frontmatter, in its string or its object form (`{path: ...}`),
 * gets the same. Any other page is returned as it is, and so is a page whose
 * source cannot be read (with a warning).
 */
export async function withGeneratedBody(
    content: string,
    filePath: string,
    settings: Settings | undefined,
    caches: GeneratedBodyCaches = {},
): Promise<string> {
    let data: Record<string, unknown> | undefined;
    try {
        data = matter(content)?.data;
    } catch {
        return content;
    }
    const kind = isSource(data?.cli) ? "cli" : isSource(data?.openapi) ? "openapi" : null;
    if (!kind) {
        return content;
    }
    const value = data![kind];

    try {
        const options = { pageDir: path.dirname(filePath) };
        const body = kind === "cli"
            ? await cliPageMarkdown(value, settings, { ...options, cache: caches.cli })
            : await openapiPageMarkdown(value, settings, { ...options, cache: caches.openapi });
        if (!body) {
            return content;
        }

        return `${content.replace(/\s*$/, "")}\n\n${body}`;
    } catch (error) {
        const text = typeof value === "string" ? value : JSON.stringify(value);
        console.warn(`Failed to render the markdown of ${text}:`, error);
        return content;
    }
}

function isSource(value: unknown): boolean {
    return !!value && (typeof value === "string" || typeof value === "object");
}
