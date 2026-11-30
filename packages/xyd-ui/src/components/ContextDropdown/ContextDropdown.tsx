import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router"
import { Popover } from "radix-ui";

import * as cn from "./ContextDropdown.styles";

export interface ContextDropdownItem {
    /** Stable identity (used for `aria-selected` matching). */
    value: string;
    label: string;
    description?: string;
    /** Pre-resolved icon ELEMENT (resolve string names in the caller's
     * React tree — see IconWrapper note). */
    icon?: React.ReactNode;
    /** Navigation target — internal (SPA Link) unless `external`. */
    href?: string;
    /** Open `href` outside the site via a plain anchor, marked with an arrow:
     * an http(s) URL in a new tab, an app's deep link (`cursor://…`,
     * `vscode:…`) in place — the browser hands it to the app. */
    external?: boolean;
    /** Action rows (no href): run and close. */
    onSelect?: () => void;
}

export interface ContextDropdownProps {
    /** Trigger label — e.g. the primary action or the current version. */
    label: string;
    icon?: React.ReactNode;
    /** The currently active item's `value` (check-marked row). */
    value?: string;
    items: ContextDropdownItem[];
    /** A split button: this action on the button itself (its `label` and
     * `icon` there), a chevron beside it opening `items`. The trigger's own
     * `label` names the chevron for assistive technology. */
    primary?: ContextDropdownItem;
}

/** Whether an external href opens in a new tab: an http(s) URL does; an
 * app's deep link stays in place so no blank tab is left behind. */
function opensInNewTab(href: string): boolean {
    return /^https?:/i.test(href);
}

/**
 * A compact contextual-actions dropdown (page context controls): a pill
 * trigger (icon + label + up/down chevron) opening a menu of rows with
 * icon + title + description — copy page, open in ChatGPT, switch the
 * page's content version, etc. With `primary` it is a split button: the
 * action on the left, the menu behind the chevron on the right.
 */
export function ContextDropdown({ label, icon, value, items, primary }: ContextDropdownProps) {
    const [open, setOpen] = useState(false)
    const hostRef = useRef<HTMLElement>(null)
    const contentRef = useRef<HTMLDivElement>(null)

    // Own dismissal (outside pointerdown + Escape): the app tree renders
    // through wrappers that keep Radix's DismissableLayer from engaging
    // reliably, so close deterministically ourselves.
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

    const trigger = primary
        ? <Popover.Trigger asChild>
            <button part="context-dropdown-trigger" data-split="true" type="button" aria-label={label}>
                <span part="context-dropdown-chevron">
                    <DownChevron />
                </span>
            </button>
        </Popover.Trigger>
        : <Popover.Trigger asChild>
            <button part="context-dropdown-trigger" type="button">
                <IconWrapper icon={icon} />
                <span part="context-dropdown-trigger-label">{label}</span>
                <span part="context-dropdown-chevron">
                    <UpDownChevron />
                </span>
            </button>
        </Popover.Trigger>

    return <xyd-context-dropdown ref={hostRef} className={cn.ContextDropdownHost} data-split={primary ? "true" : undefined}>
        <Popover.Root open={open} onOpenChange={setOpen}>
            {primary ? <$Primary item={primary} /> : null}
            {trigger}

            <Popover.Portal>
            <Popover.Content ref={contentRef} part="context-dropdown-content" align="end" sideOffset={6}>
                {items.map((item) => {
                    const row = <>
                        <IconWrapper icon={item.icon} boxed />
                        <span part="context-dropdown-label-group">
                            <span part="context-dropdown-label">
                                {item.label}
                                {item.href && item.external ? <span part="context-dropdown-external"><ExternalArrow /></span> : null}
                            </span>
                            {item.description && <span part="context-dropdown-description">{item.description}</span>}
                        </span>
                    </>
                    const selected = !!value && item.value === value

                    if (item.href && item.external) {
                        const newTab = opensInNewTab(item.href)
                        return <a
                            key={item.value}
                            part="context-dropdown-item"
                            href={item.href}
                            target={newTab ? "_blank" : undefined}
                            rel={newTab ? "noopener noreferrer" : undefined}
                            onClick={() => setOpen(false)}
                        >{row}</a>
                    }
                    if (item.href) {
                        return <Link
                            key={item.value}
                            part="context-dropdown-item"
                            aria-selected={selected}
                            to={item.href}
                            onClick={() => setOpen(false)}
                        >{row}</Link>
                    }
                    return <button
                        key={item.value}
                        part="context-dropdown-item"
                        type="button"
                        aria-selected={selected}
                        onClick={() => {
                            item.onSelect?.()
                            setOpen(false)
                        }}
                    >{row}</button>
                })}
            </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    </xyd-context-dropdown>
}

/** The split button's action: a button running `onSelect`, or a link. */
function $Primary({ item }: { item: ContextDropdownItem }) {
    const content = <>
        <IconWrapper icon={item.icon} />
        <span part="context-dropdown-trigger-label">{item.label}</span>
    </>
    if (item.href) {
        const newTab = item.external && opensInNewTab(item.href)
        return <a
            part="context-dropdown-primary"
            href={item.href}
            target={newTab ? "_blank" : undefined}
            rel={newTab ? "noopener noreferrer" : undefined}
        >{content}</a>
    }
    return <button part="context-dropdown-primary" type="button" onClick={() => item.onSelect?.()}>
        {content}
    </button>
}

// Icons arrive as ELEMENTS — resolved by the caller (the framework layer):
// xyd-ui's bundled Icon context is a different instance than the app's
// IconProvider, so string names would never resolve here.
function IconWrapper({ icon, boxed }: { icon?: React.ReactNode, boxed?: boolean }) {
    if (!icon) return null
    return <span part={boxed ? "context-dropdown-item-icon" : "context-dropdown-trigger-icon"}>
        {icon}
    </span>
}

function DownChevron() {
    return <svg width={12} height={12} viewBox="0 0 12 12" fill="none" aria-hidden="true">
        <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
}

function ExternalArrow() {
    return <svg width={10} height={10} viewBox="0 0 10 10" fill="none" aria-hidden="true">
        <path d="M3 2H8V7M8 2L2 8" stroke="currentColor" strokeWidth={1.25} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
}

function UpDownChevron() {
    return <svg width={10} height={14} viewBox="0 0 10 14" fill="none">
        <path d="M2 5L5 2L8 5" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
        <path d="M2 9L5 12L8 9" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
}
