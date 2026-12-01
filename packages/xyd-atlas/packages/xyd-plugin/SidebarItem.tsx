import React from "react"

import { Badge } from "@xyd-js/components/writer"

import { methodGlyph, sidebarMethod, type MethodGlyph } from "./method"

/** `atlas.sidebar.methods: "badge"` (the default): the method's name after the title. */
export function SidebarItemRight(props: any) {
    const method = sidebarMethod(props?.pageMeta)
    if (!method) {
        return null
    }

    return <div data-active={props?.active ? "true" : undefined} data-atlas-oas-method={method}>
        <Badge size="xs">
            {method === "DELETE" ? "DEL" : method}
        </Badge>
    </div>
}

/**
 * `atlas.sidebar.methods: "icon"`: an arrow in a tinted square
 * before the title, filled on the active row. The method's name stays in the
 * row's text for assistive technology and shows on hover.
 */
export function SidebarMethodIcon(props: any) {
    const method = sidebarMethod(props?.pageMeta)
    if (!method) {
        return null
    }

    return <span
        part="method-icon"
        data-atlas-oas-method={method}
        data-glyph={methodGlyph(method)}
        data-active={props?.active ? "true" : undefined}
        title={method}
    >
        <MethodGlyphSvg glyph={methodGlyph(method)} />
        <span part="method-icon-label">{method}</span>
    </span>
}

function MethodGlyphSvg({ glyph }: { glyph: MethodGlyph }) {
    return <svg width={12} height={12} viewBox="0 0 12 12" fill="none" aria-hidden="true">
        <path d={GLYPH_PATHS[glyph]} stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
}

const GLYPH_PATHS: Record<MethodGlyph, string> = {
    // ↙ data comes to you
    read: "M8.5 3.5L3.5 8.5M3.5 4.5V8.5H7.5",
    // ↗ data goes out
    write: "M3.5 8.5L8.5 3.5M4.5 3.5H8.5V7.5",
    // ×
    delete: "M3.75 3.75L8.25 8.25M8.25 3.75L3.75 8.25",
    // </>
    other: "M4 3.5L1.5 6L4 8.5M8 3.5L10.5 6L8 8.5M6.75 2.5L5.25 9.5",
}
