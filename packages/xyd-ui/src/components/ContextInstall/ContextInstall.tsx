import React, { useEffect, useId, useRef, useState } from "react";
import { Popover } from "radix-ui";

import * as cn from "./ContextInstall.styles";

export interface ContextInstallTab {
    /** Stable identity of the tab. */
    value: string;
    title: string;
    /** Pre-resolved icon ELEMENT (resolved in the caller's React tree). */
    icon?: React.ReactNode;
    /** The commands, one per line. */
    code: string;
}

export interface ContextInstallProps {
    /** Trigger label, e.g. "Install AI toolkit". */
    label: string;
    icon?: React.ReactNode;
    /** The intro above the tabs. */
    description?: string;
    /** A link after the intro. */
    link?: { label: string; href: string };
    tabs: ContextInstallTab[];
    /** The copy button's accessible name. Default "Copy". */
    copyLabel?: string;
    /** Called with the tab whose code was copied. */
    onCopy?: (tab: ContextInstallTab) => void;
}

/**
 * An install panel (page context controls): a pill trigger opening a panel
 * with a short intro, an optional link and one tab per client — each a code
 * block with line numbers and a copy button. The tabs are a tablist: the
 * arrow keys, Home and End move between them.
 */
export function ContextInstall({ label, icon, description, link, tabs, copyLabel = "Copy", onCopy }: ContextInstallProps) {
    const [open, setOpen] = useState(false)
    const [active, setActive] = useState(0)
    const [copied, setCopied] = useState(false)
    const hostRef = useRef<HTMLElement>(null)
    const contentRef = useRef<HTMLDivElement>(null)
    const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
    const baseId = `xyd-install-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`

    // Own dismissal (outside pointerdown + Escape), as ContextDropdown does.
    useEffect(() => {
        if (!open) return
        const onPointerDown = (e: PointerEvent) => {
            const t = e.target as Node | null
            if (t && (hostRef.current?.contains(t) || contentRef.current?.contains(t))) return
            setOpen(false)
        }
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") setOpen(false)
        }
        document.addEventListener("pointerdown", onPointerDown, true)
        document.addEventListener("keydown", onKeyDown, true)
        return () => {
            document.removeEventListener("pointerdown", onPointerDown, true)
            document.removeEventListener("keydown", onKeyDown, true)
        }
    }, [open])

    useEffect(() => {
        if (!copied) return
        const timer = setTimeout(() => setCopied(false), 2000)
        return () => clearTimeout(timer)
    }, [copied])

    const current = tabs[Math.min(active, tabs.length - 1)]
    if (!current) return null

    const select = (index: number, focus: boolean) => {
        setActive(index)
        setCopied(false)
        if (focus) tabRefs.current[index]?.focus()
    }

    const onTabKeyDown = (e: React.KeyboardEvent) => {
        const last = tabs.length - 1
        const keys: Record<string, number> = {
            ArrowRight: active === last ? 0 : active + 1,
            ArrowLeft: active === 0 ? last : active - 1,
            Home: 0,
            End: last,
        }
        if (e.key in keys) {
            e.preventDefault()
            select(keys[e.key], true)
        }
    }

    const copy = () => {
        navigator.clipboard?.writeText(current.code)
        setCopied(true)
        onCopy?.(current)
    }

    const lines = current.code.replace(/\s+$/, "").split("\n")

    return <xyd-context-install ref={hostRef} className={cn.ContextInstallHost}>
        <Popover.Root open={open} onOpenChange={setOpen}>
            <Popover.Trigger asChild>
                <button part="context-install-trigger" type="button">
                    {icon ? <span part="context-install-trigger-icon">{icon}</span> : null}
                    <span part="context-install-trigger-label">{label}</span>
                    <span part="context-install-chevron"><DownChevron /></span>
                </button>
            </Popover.Trigger>

            <Popover.Portal>
                <Popover.Content ref={contentRef} part="context-install-content" align="end" sideOffset={6}>
                    {description || link ? <p part="context-install-description">
                        {description}
                        {description && link ? " " : null}
                        {link ? <a part="context-install-link" href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a> : null}
                    </p> : null}

                    <div part="context-install-tabs" role="tablist" aria-label={label} onKeyDown={onTabKeyDown}>
                        {tabs.map((tab, i) => {
                            const selected = i === active
                            return <button
                                key={tab.value}
                                ref={(el) => { tabRefs.current[i] = el }}
                                part="context-install-tab"
                                type="button"
                                role="tab"
                                id={`${baseId}-tab-${i}`}
                                aria-selected={selected}
                                aria-controls={`${baseId}-panel`}
                                tabIndex={selected ? 0 : -1}
                                onClick={() => select(i, false)}
                            >
                                {tab.icon ? <span part="context-install-tab-icon">{tab.icon}</span> : null}
                                <span part="context-install-tab-title">{tab.title}</span>
                            </button>
                        })}
                    </div>

                    <div
                        part="context-install-panel"
                        role="tabpanel"
                        id={`${baseId}-panel`}
                        aria-labelledby={`${baseId}-tab-${active}`}
                        data-tab={current.value}
                    >
                        <pre part="context-install-code"><code>{lines.map((line, i) =>
                            <span key={i} part="context-install-line">{line}{i < lines.length - 1 ? "\n" : null}</span>
                        )}</code></pre>
                        <button
                            part="context-install-copy"
                            type="button"
                            aria-label={copyLabel}
                            data-copied={copied ? "true" : undefined}
                            onClick={copy}
                        >
                            {copied ? <CheckIcon /> : <CopyIcon />}
                        </button>
                    </div>
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    </xyd-context-install>
}

function DownChevron() {
    return <svg width={12} height={12} viewBox="0 0 12 12" fill="none" aria-hidden="true">
        <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
}

function CopyIcon() {
    return <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
}

function CheckIcon() {
    return <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20 6 9 17l-5-5" />
    </svg>
}
