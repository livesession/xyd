/**
 * The HTTP method of an API reference page, from its `openapi` frontmatter
 * (`<source>#<METHOD> <path>`), upper-cased; `""` for any other page: an
 * object page (`#components/schemas/…`) or a source with no operation.
 */
export function sidebarMethod(pageMeta: any): string {
    const openapi = typeof pageMeta?.openapi === "string" ? pageMeta.openapi : ""
    const region = openapi.includes("#") ? openapi.slice(openapi.indexOf("#") + 1) : openapi
    const [method = ""] = region.trim().split(/\s+/)

    return /^[A-Za-z]+$/.test(method) ? method.toUpperCase() : ""
}

/** The arrow an icon draws for a method: a read, a write, a delete, or any other. */
export type MethodGlyph = "read" | "write" | "delete" | "other"

export function methodGlyph(method: string): MethodGlyph {
    switch (method.toUpperCase()) {
        case "GET":
        case "HEAD":
        case "OPTIONS":
            return "read"
        case "POST":
        case "PUT":
        case "PATCH":
            return "write"
        case "DELETE":
            return "delete"
        default:
            return "other"
    }
}
