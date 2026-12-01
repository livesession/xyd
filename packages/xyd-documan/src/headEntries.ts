import type { HeadConfig } from "@xyd-js/core";

/**
 * `theme.head` after the plugins ran: the plugins' settings (which already
 * carry the site's own entries, with the plugins' added) followed by the
 * site's entries, each entry once. Without the dedupe every entry of the
 * site's own was emitted twice: a stylesheet linked twice, an analytics
 * script run twice.
 */
export function mergeHeadEntries(
    ...lists: (HeadConfig[] | undefined)[]
): HeadConfig[] {
    const seen = new Set<string>();
    const merged: HeadConfig[] = [];
    for (const entry of lists.flatMap((list) => list || [])) {
        const key = JSON.stringify(entry);
        if (seen.has(key)) continue;
        seen.add(key);
        merged.push(entry);
    }
    return merged;
}
