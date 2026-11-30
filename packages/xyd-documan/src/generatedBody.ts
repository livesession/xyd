import type { Settings } from "@xyd-js/core";

/**
 * A page's raw markdown with the body a generated page renders from its
 * frontmatter: a generated CLI command page gets its command, a generated
 * API reference page its operation or object, as markdown after the
 * frontmatter (`@xyd-js/content`'s `withGeneratedBody`, which the page
 * loaders use for the text "Copy page" copies). Any other page is returned
 * as it is.
 */
export async function withGeneratedBody(
    content: string,
    filePath: string,
    settings: Settings,
    cliSpecs: Map<string, Promise<unknown>>,
    openapiSpecs: Map<string, Promise<any>> = new Map(),
): Promise<string> {
    const { withGeneratedBody: generated } = await import("@xyd-js/content");

    return generated(content, filePath, settings, { cli: cliSpecs, openapi: openapiSpecs });
}
