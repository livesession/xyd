import * as fs from "node:fs";

import type { Settings } from "@xyd-js/core";
import { deferencedOpenAPI, oapSchemaToReferences } from "@xyd-js/openapi";
import type { Definition, DefinitionProperty, Reference } from "@xyd-js/uniform";

import { parseImportPath } from "../packages/md/plugins/functions/utils";

import { resolveApiFileOptions } from "./apiFileOptions";
import { fence, headingText, inlineCode, resolveCliSource, text } from "./cliMarkdown";

// ---------------------------------------------------------------------------
// The markdown body of a generated API reference page's `.md` twin.
//
// A generated operation or object page is a virtual markdown file holding only
// its frontmatter (`openapi: <source>#<region>`): the page renders the
// reference from the OpenAPI document. Its raw `.md` route — what `llms.txt`
// links to, what "View as Markdown" opens and "Copy page" copies — is that same
// file, so without a body it carried none of what the page shows. These
// helpers convert the operation the way the page does (the same document,
// region and options) and write it as markdown: the title, the request line,
// the description, the required scopes, every section (parameters, the request
// body, each response) and the code samples.
// ---------------------------------------------------------------------------

/** One dereferenced OpenAPI document per source and version of its file,
 * shared by the pages of one pass (or of the process: the default). */
export type OpenapiSpecCache = Map<string, Promise<OpenapiSpec>>;

/** The process's documents, for callers without a cache of their own (the
 * page loaders): keyed by the file's mtime, so an edited document is read
 * again. */
const processCache: OpenapiSpecCache = new Map();

interface OpenapiSpec {
    schema: any;
    /** The document's own top-level `servers`: the conversion unions the
     * path-level ones into the shared object, so it is reset before each. */
    servers: unknown;
}

export interface OpenapiPageMarkdownOptions {
    /** The docs root that a `~/` source is relative to (the working directory by default). */
    cwd?: string;
    /** The directory of the page, which a relative source is relative to (the docs root by default). */
    pageDir?: string;
    /** Documents already loaded in this pass, by resolved source (the
     * process's cache by default). */
    cache?: OpenapiSpecCache;
}

/**
 * The markdown of the references a page names in its `openapi` frontmatter
 * (`openapi: ~/openapi.yaml#GET /widgets`): what the page renders, as
 * markdown. The value is read the way the page reads it: the string or the
 * object form's `path`; the regions after the first `#`; the source through
 * `engine.paths`, `~/` and the page's directory, with the source's
 * `api.openapi` options. Empty when the value names nothing of the document.
 */
export async function openapiPageMarkdown(
    openapi: unknown,
    settings?: Settings,
    options: OpenapiPageMarkdownOptions = {},
): Promise<string> {
    const cwd = options.cwd || process.cwd();
    const value = frontmatterPath(openapi);
    if (!value) {
        return "";
    }

    const { filePath, regions } = parseImportPath(value);
    if (!filePath) {
        return "";
    }

    const resolved = resolveCliSource(filePath, settings, cwd, options.pageDir || cwd);

    const cache = options.cache || processCache;
    const key = specCacheKey(resolved);
    let load = cache.get(key);
    if (!load) {
        // an older version of the same file goes
        for (const stale of cache.keys()) {
            if (stale.startsWith(`${resolved}:`)) cache.delete(stale);
        }
        load = deferencedOpenAPI(resolved).then((schema: any) => ({
            schema,
            servers: Array.isArray(schema?.servers) ? schema.servers.slice() : schema?.servers,
        }));
        // a failed read is not kept: the next page tries again
        load.catch(() => {
            if (cache.get(key) === load) cache.delete(key);
        });
        cache.set(key, load);
    }
    const spec = await load;
    if (!spec?.schema) {
        return "";
    }
    spec.schema.servers = Array.isArray(spec.servers) ? spec.servers.slice() : spec.servers;

    const apiOptions = resolveApiFileOptions(settings?.api?.openapi, resolved);
    const references = oapSchemaToReferences(spec.schema, {
        regions: regions.map((region) => region.name),
        ...(apiOptions?.objectsGroup ? { objectsGroup: apiOptions.objectsGroup } : {}),
        ...(apiOptions?.objectsLayout ? { objectsLayout: apiOptions.objectsLayout } : {}),
        ...(apiOptions?.operationPaths ? { operationPaths: apiOptions.operationPaths } : {}),
    }) as unknown as Reference[];

    return openapiReferencesMarkdown(references);
}

/** A source's cache key: a URL as is, a file with its mtime. */
function specCacheKey(resolved: string): string {
    if (/^https?:\/\//i.test(resolved)) return resolved;
    try {
        return `${resolved}:${fs.statSync(resolved).mtimeMs}`;
    } catch {
        return `${resolved}:`;
    }
}

/** The `<source>#<regions>` a frontmatter value holds: the string itself, or
 * the object form's `path`. */
function frontmatterPath(value: unknown): string {
    if (typeof value === "string") {
        return value.trim();
    }
    const objectPath = value && typeof value === "object" ? (value as { path?: unknown }).path : undefined;

    return typeof objectPath === "string" ? objectPath.trim() : "";
}

/** Every reference as markdown, one after another. */
export function openapiReferencesMarkdown(references: Reference[]): string {
    return (references || [])
        .map(openapiReferenceMarkdown)
        .filter(Boolean)
        .join("\n");
}

/**
 * One API reference as markdown: `# title`, the request line (`GET <URL>`)
 * as an http block, the description, the required scopes, a `##` section per
 * definition — its rows as a list, nested rows indented; a definition with
 * variants (one per response status or content type) a `###` per variant —
 * and the code samples, each group under its description.
 */
export function openapiReferenceMarkdown(reference: Reference): string {
    if (!reference) {
        return "";
    }

    const out: string[] = [];
    out.push(`# ${headingText(reference.title || "")}`);

    const context = (reference.context || {}) as {
        method?: string;
        path?: string;
        fullPath?: string;
        scopes?: unknown;
    };
    const target = context.fullPath || context.path;
    if (context.method && target) {
        out.push(fence(`${context.method.toUpperCase()} ${target}`, "http"));
    }

    const description = text(reference.description);
    if (description) {
        out.push(description);
    }

    const scopes = Array.isArray(context.scopes) ? context.scopes.filter((s) => typeof s === "string" && s) : [];
    if (scopes.length) {
        out.push(`Required scopes: ${scopes.map((s) => inlineCode(String(s))).join(", ")}`);
    }

    for (const definition of reference.definitions || []) {
        const section = definitionMarkdown(definition);
        if (section) {
            out.push(section);
        }
    }

    let lastHeading = "";
    for (const group of reference.examples?.groups || []) {
        const blocks: string[] = [];
        for (const example of group.examples || []) {
            for (const tab of example.codeblock?.tabs || []) {
                const code = String(tab.code ?? "");
                if (code.trim()) {
                    blocks.push(fence(code, String(tab.language || "")));
                }
            }
        }
        if (!blocks.length) {
            continue;
        }

        const heading = group.description || "Examples";
        if (heading !== lastHeading) {
            out.push(`## ${headingText(heading)}`);
            lastHeading = heading;
        }
        out.push(...blocks);
    }

    return out.join("\n\n") + "\n";
}

/** A definition as a `##` section: its rows, or a `###` per variant with
 * rows; empty when nothing in it has a row. */
function definitionMarkdown(definition: Definition): string {
    if (!definition?.title) {
        return "";
    }

    const parts: string[] = [];
    const rows = visibleRows(definition.properties);
    if (rows.length) {
        parts.push(apiPropertyList(rows, 0));
    }
    for (const variant of definition.variants || []) {
        const variantRows = visibleRows(variant.properties);
        if (!variant.title || !variantRows.length) {
            continue;
        }
        const variantDescription = text(variant.description);
        parts.push(
            [`### ${headingText(variant.title)}`, variantDescription, apiPropertyList(variantRows, 0)]
                .filter(Boolean)
                .join("\n\n"),
        );
    }
    if (!parts.length) {
        return "";
    }

    const definitionDescription = text(definition.description);
    return [`## ${headingText(definition.title)}`, definitionDescription, ...parts].filter(Boolean).join("\n\n");
}

function visibleRows(rows: DefinitionProperty[] | undefined): DefinitionProperty[] {
    return (rows || []).filter((row) => !!row && !hasMeta(row, "internal", "true"));
}

/** The rows of a section as a list: `` - `name` (type, required): description ``,
 * an object's or an array item's fields nested under it (to a depth of six:
 * a recursive schema stops there). */
function apiPropertyList(rows: DefinitionProperty[], depth: number): string {
    const indent = "  ".repeat(depth);

    return visibleRows(rows)
        .map((row) => {
            const flags: string[] = [];
            const type = typeOf(row);
            if (type) {
                flags.push(type);
            }
            if (hasMeta(row, "required", "true")) {
                flags.push("required");
            }
            if (hasMeta(row, "deprecated", "true")) {
                flags.push("deprecated");
            }
            const defaults = metaValue(row, "defaults");
            if (defaults !== undefined && defaults !== "") {
                flags.push(`default: ${inlineCode(String(defaults))}`);
            }

            let line = `${indent}- ${row.name ? inlineCode(row.name) : ""}`;
            if (flags.length) {
                line += ` (${flags.join(", ")})`;
            }

            const parts: string[] = [];
            const description = text(row.description);
            if (description) {
                parts.push(description);
            }
            const values = enumValues(row);
            if (values.length) {
                parts.push(`One of: ${values.map(inlineCode).join(", ")}.`);
            }
            const example = metaValue(row, "example");
            if (example !== undefined && example !== "" && typeof example !== "object") {
                parts.push(`Example: ${inlineCode(String(example))}.`);
            }
            if (parts.length) {
                line += `: ${parts.join(" ").replace(/\n/g, `\n${indent}  `)}`;
            }

            const children = depth < 6 ? childRows(row) : [];
            if (children.length) {
                line += `\n${apiPropertyList(children, depth + 1)}`;
            }

            return line;
        })
        .join("\n");
}

/** A row's short type: `string`, `array of widget`, `card or transfer`, the
 * linked object's name for an object; "" when there is nothing to say. */
function typeOf(row: DefinitionProperty, seen = 0): string {
    if (seen > 6) {
        return "";
    }
    switch (row.type) {
        case "$$array": {
            const item = arrayItem(row);
            const itemType = item ? typeOf(item, seen + 1) : "";
            return itemType ? `array of ${itemType}` : "array";
        }
        case "$$enum":
            return row.ofProperty && !String(row.ofProperty.type || "").startsWith("$$")
                ? String(row.ofProperty.type)
                : "enum";
        case "$$union":
        case "$$xor": {
            const labels = [...new Set((row.properties || []).map((alt) => typeOf(alt, seen + 1)).filter(Boolean))];
            return labels.length ? labels.join(" or ") : "";
        }
    }
    const type = typeof row.type === "string" && !row.type.startsWith("$$") ? row.type : "";
    const symbol = (row as { symbolDef?: { label?: string } }).symbolDef?.label;
    if ((type === "object" || (!type && (row.properties || []).length)) && symbol) {
        return symbol;
    }
    return type || ((row.properties || []).length ? "object" : "");
}

/** An array's item: its `ofProperty`, or its one unnamed child, or its fields. */
function arrayItem(row: DefinitionProperty): DefinitionProperty | undefined {
    if (row.ofProperty) {
        return row.ofProperty;
    }
    const children = row.properties || [];
    if (children.length === 1 && !children[0].name) {
        return children[0];
    }
    return children.length ? ({ name: "", type: "object", description: "", properties: children } as DefinitionProperty) : undefined;
}

/** The fields shown under a row: an object's, an array item's. */
function childRows(row: DefinitionProperty): DefinitionProperty[] {
    if (row.type === "$$enum" || row.type === "$$union" || row.type === "$$xor") {
        return [];
    }
    if (row.type === "$$array") {
        const item = arrayItem(row);
        return item && item.type !== "$$array" ? (item.properties || []).filter((child) => !!child.name) : [];
    }
    return (row.properties || []).filter((child) => !!child.name);
}

/** An enum's values (its children's names). */
function enumValues(row: DefinitionProperty): string[] {
    if (row.type !== "$$enum") {
        return [];
    }
    return (row.properties || []).map((value) => String(value.name ?? "")).filter(Boolean);
}

function metaValue(row: DefinitionProperty, name: string): unknown {
    return row.meta?.find((m) => m.name === name)?.value;
}

function hasMeta(row: DefinitionProperty, name: string, value: string): boolean {
    return !!row.meta?.some((m) => m.name === name && String(m.value) === value);
}
