import React, { useEffect, useRef } from "react"
import { Link, useLocation } from "react-router"

import { UICollapse } from "./Collapse";

import * as cn from "./Sidebar.styles";

export interface UISidebarProps {
    children: React.ReactNode;
    footerItems?: React.ReactNode;
    /** Pinned content rendered ABOVE the scrollable item list (stays visible on scroll). */
    fixedTop?: React.ReactNode;
    className?: string;
    scrollShadow?: boolean;
    scrollTransition?: "smooth" | "instant";
    groupCase?: "none" | "uppercase";
    /**
     * Which element scrolls. `"list"` (default): only the item list scrolls, below
     * the fixed region. `"sidebar"`: the WHOLE sidebar scrolls (the scrollbar spans
     * its full height) and the fixed region sticks to the top.
     */
    scroll?: "list" | "sidebar";
}

export function UISidebar({ children, footerItems, fixedTop, className, scrollShadow, scrollTransition = 'instant', groupCase, scroll = "list" }: UISidebarProps) {
    const listRef = useRef<HTMLUListElement>(null);
    const hostRef = useRef<HTMLElement>(null);

    // Active-item centering must target the element that actually scrolls.
    useSidebarScrollTransition(scroll === "sidebar" ? hostRef : listRef, scrollTransition);

    // TODO: in the future theming api?
    return <xyd-sidebar
        ref={hostRef}
        className={`${cn.SidebarHost} ${className || ""}`}
        data-group-case={groupCase}
        data-scroll={scroll === "sidebar" ? "sidebar" : undefined}
    >
        {scrollShadow && <div part="scroll-shadow" />}

        {fixedTop && <div part="fixed">{fixedTop}</div>}

        <ul part="list" ref={listRef}>
            {children}
        </ul>

        {
            footerItems && <div part="footer">
                <ul>
                    {footerItems}
                </ul>
            </div>
        }
    </xyd-sidebar>
}

export interface UISidebarItemProps {
    children: React.ReactNode;
    button?: boolean;
    href?: string;
    active?: boolean;
    activeTheme?: "secondary";
    isParentActive?: boolean;
    ghost?: boolean;
    icon?: React.ReactNode;
    group?: false;
    onClick?: (v: any) => void
    /**
     * A `button` item that folds a `UISidebar.SubTree` (a nested group): whether
     * that subtree is open, rendered as `aria-expanded`. Left out, the button
     * carries no `aria-expanded` (it folds nothing).
     */
    expanded?: boolean;
    /** A `button` item: the id of the `UISidebar.SubTree` it folds, rendered
     *  as `aria-controls`. */
    controls?: string;
}

UISidebar.ItemGroup = function SidebarItemGroup({ children, asToc }: { children: React.ReactNode, asToc?: boolean }) {
    return <div part="item-group" data-astoc={asToc ? "true" : undefined}>
        {children}
    </div>
}

UISidebar.Item = function SidebarItem({
    children,
    button,
    href,
    active,
    activeTheme,
    isParentActive,
    ghost,
    icon,
    group,
    onClick,
    expanded,
    controls,
}: UISidebarItemProps) {
    const [firstChild, ...restChilds] = React.Children.toArray(children)

    const ButtonOrAnchor = ghost ? "div" : button ? 'button' : Link

    // A trailing slash goes, except on the site's root (`/`), which is a link too.
    let h = href && href !== "/" && href.endsWith("/") ? href.slice(0, -1) : href

    let target = ""
    if (href?.startsWith("http://") || href?.startsWith("https://")) {
        target = "_blank"
    }

    // Per element: the link's props (`prefetch` is the router link's own — on
    // any other element it would leak into the DOM as an attribute), the
    // nested-group toggle's (a plain button that never submits, with its
    // open state and the subtree it folds), nothing on a ghost row.
    const elementProps = ghost
        ? {}
        : button
            ? {
                type: "button" as const,
                "aria-expanded": expanded,
                "aria-controls": controls,
            }
            : {
                href: h,
                ...(h ? { to: h } : {}),
                ...(target ? { target } : {}),
                prefetch: "intent" as const,
            }

    return <li
        part="item"
        className={cn.ItemHost}
        data-theme={activeTheme}
        data-ghost={ghost ? String(ghost) : undefined}
    >
        {
            group !== false && <ButtonOrAnchor
                part={`item-${button ? "button" : "link"}`}
                {...(elementProps as any)}
                onClick={onClick}
            >
                <div
                    part="primary-item"
                    data-parent-active={isParentActive}
                    data-active={active}
                    data-ghost={ghost ? String(ghost) : undefined}
                >
                    <>
                        {icon}

                        {firstChild}
                    </>
                </div>
            </ButtonOrAnchor>
        }

        {restChilds}
    </li>
}

export interface UISidebarItemHeaderProps {
    children: React.ReactNode;
    icon?: React.ReactNode;
    /**
     * Makes the header the toggle of a collapsible top-level group: a button
     * carrying the group's name and a chevron, `aria-expanded` from `open`,
     * `aria-controls` the id of the `UISidebar.GroupTree` it folds. Without it
     * the header is static, as a top-level group's always was.
     */
    toggle?: {
        open: boolean;
        onToggle: () => void;
        controls?: string;
    };
}

/**
 * Boundary between two sidebar groups where the second has no header.
 *
 * A themed divider is normally drawn above a group header, so a group with
 * `group: false` — used to get a heading-less sidebar — produced no visual break
 * at all and its items ran into the previous group's. Presentational: the break
 * is already conveyed by the grouping to anything that reads structure.
 */
UISidebar.ItemSeparator = function SidebarItemSeparator() {
    return <li part="item-separator" role="presentation" />
}

UISidebar.ItemHeader = function SidebarItemHeader({ children, icon, toggle }: UISidebarItemHeaderProps) {
    if (toggle) {
        return <li
            part="item-header"
            className={cn.ItemHeaderHost}
            data-collapsible="true"
            data-open={String(toggle.open)}
        >
            <button
                type="button"
                part="item-header-toggle"
                aria-expanded={toggle.open}
                aria-controls={toggle.controls}
                onClick={toggle.onToggle}
            >
                {icon}
                <span part="item-header-title">{children}</span>
            </button>
        </li>
    }

    return <li part="item-header" className={cn.ItemHeaderHost}>
        {icon}
        {children}
    </li>
}


export interface UISidebarItemBody {
    title: React.ReactNode;
    right?: React.ReactNode;
}

UISidebar.ItemBody = function SidebarItemBody({ title, right }: UISidebarItemBody) {
    return <div part="item-title-container">

        <div part="item-title">
            {title}
        </div>

        {right}
    </div>
}


export interface UISidebarSubTreeProps {
    children: React.ReactNode;
    isOpen?: boolean;
    /** the id the folding `Item` points at with `controls` (`aria-controls`) */
    id?: string;
}

UISidebar.SubTree = function SidebarSubItem({ children, isOpen, id }: UISidebarSubTreeProps) {
    return <ul part="subtree" id={id} className={cn.TreeHost}>
        <UICollapse isOpen={isOpen || false}>
            {children}
        </UICollapse>
    </ul>
}

export interface UISidebarGroupTreeProps {
    children: React.ReactNode;
    isOpen?: boolean;
    /** the id a toggling `ItemHeader` points at with `aria-controls` */
    id?: string;
}

/**
 * The rows of a collapsible top-level group, folded under its header's toggle.
 * A row of the list itself — so the themes' spacing rules still see an
 * `[part="item"]` before the next header — holding one ROOT-level subtree: the
 * same `xyd-collapse` mechanism as a nested group's, without its indent.
 */
UISidebar.GroupTree = function SidebarGroupTree({ children, isOpen, id }: UISidebarGroupTreeProps) {
    return <li part="item" data-group-tree="true">
        <ul part="subtree" data-root="true" id={id} className={cn.TreeHost}>
            <UICollapse isOpen={isOpen || false}>
                {children}
            </UICollapse>
        </ul>
    </li>
}

// TODO: move to shared code
function useSidebarScrollTransition(
    listRef: React.RefObject<HTMLElement | null>,
    scrollTransition: "smooth" | "instant" | "auto" = 'auto'
) {
    const location = useLocation();
    const isFirstLoad = useRef(true);

    const scrollToActiveElement = (delay: number, logPrefix: string, behavior: ScrollBehavior = 'instant', forceScroll: boolean = false) => {
        const timeoutId = setTimeout(() => {
            if (listRef.current) {
                const activeElement = listRef.current.querySelector('[data-active="true"]');
                if (activeElement) {
                    // Resolve the element that ACTUALLY scrolls rather than trusting the
                    // ref we were handed. With scroll="sidebar" that is the host — but the
                    // stylesheet hands the scroll to [part="list"] whenever a pinned region
                    // is present, and centering against a box with no overflow is a silent
                    // no-op: the active row just never comes into view on a deep link.
                    const root = listRef.current as HTMLElement;
                    const container: HTMLElement = root.scrollHeight > root.clientHeight
                        ? root
                        : ((root.querySelector('[part="list"]') as HTMLElement | null) ?? root);
                    const containerRect = container.getBoundingClientRect();
                    const elementRect = activeElement.getBoundingClientRect();
                    
                    // Check if the active element is visible in the container
                    const isElementVisible = (
                        elementRect.top >= containerRect.top &&
                        elementRect.bottom <= containerRect.bottom
                    );
                    
                    // Scroll if element is not visible OR if forceScroll is true (for first load)
                    if (!isElementVisible || forceScroll) {
                        const containerHeight = container.clientHeight;
                        const elementTop = elementRect.top - containerRect.top;
                        const elementHeight = activeElement.clientHeight;
                        const scrollTop = container.scrollTop;

                        // Calculate the position to center the element
                        const targetScroll = scrollTop + elementTop - (containerHeight / 2) + (elementHeight / 2);

                        // const reason = forceScroll ? 'first load' : 'element not visible';
                        // console.log(`🔄 Sidebar ${logPrefix} scrollTo (${reason})`, targetScroll, activeElement);
                        container.scrollTo({
                            top: targetScroll,
                            behavior
                        });
                    } else {
                        // console.log(`🔄 Sidebar ${logPrefix} - element already visible, skipping scroll`, activeElement);
                    }
                }
            }
        }, delay);

        return timeoutId;
    };

    useEffect(() => {
        if (isFirstLoad.current) {
            // Skip navigation changes on first load
            isFirstLoad.current = false;
            return;
        }

        const timeoutId = scrollToActiveElement(50, 'useEffect', scrollTransition as ScrollBehavior, false);
        return () => clearTimeout(timeoutId);
    }, [location.pathname, scrollTransition]);

    // Only scroll to active element on initial load
    useEffect(() => {
        const timeoutId = scrollToActiveElement(100, 'initial load', 'instant', true); // Always scroll on first load
        return () => clearTimeout(timeoutId);
    }, []); // Empty dependency array for initial load only
}