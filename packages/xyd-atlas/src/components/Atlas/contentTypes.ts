/** `atlas.contentTypes`: `false` hides every content-type switch; `{ min }`
 * shows one only with at least `min` content types to pick from. */
export type AtlasContentTypesConfig = false | { min?: number };

/** Whether a content-type switch with `count` content types shows under
 * `atlas.contentTypes` (shown always by default). */
export function contentTypesShown(count: number, config?: AtlasContentTypesConfig): boolean {
    if (config === false) return false;
    return count >= Math.max(1, config?.min ?? 1);
}

/** The fewest tabs a response's code shows its content-type tabs with (a
 * `CodeSample`'s `languagesMin`), or `undefined` for the default. */
export function contentTypesMin(config?: AtlasContentTypesConfig): number | undefined {
    if (config === false) return Number.POSITIVE_INFINITY;
    return config?.min;
}
