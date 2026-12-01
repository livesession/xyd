// server-only

import { Sidebar, MetadataMap, Settings, SidebarRoute, Metadata, PageURL, TranslationCatalog, resolveI18nDeep, asTocEnabled, asTocOptions } from "@xyd-js/core";
import { pageFrontMatters } from "@xyd-js/content";
import { IBreadcrumb, INavLinks } from "@xyd-js/ui";

import { FwSidebarItemProps } from "../react";
import { isRoutePrefix } from "../react/utils/routePrefix";
import { resolveLocaleSettings } from "./locale";
import { resolveBreadcrumbs } from "./breadcrumbs";

// TODO: framework vs content responsibility

// mapSettingsToProps maps @xyd-js/core settings into xyd props
export async function mapSettingsToProps(
    settings: Settings,
    pagePathMapping: { [key: string]: string },
    slug: string,
    frontmatters?: MetadataMap,
    locale?: string,
): Promise<{
    groups: FwSidebarItemProps[],
    breadcrumbs: IBreadcrumb[]
    navlinks?: INavLinks
    hiddenPages?: { [key: string]: boolean }
    metadata?: Metadata | null
}> {
    let uniqIndex = 0
    // i18n: when languages[] is configured, swap the navigation source for
    // the matching language entry (already pre-prefixed by pluginDocs).
    const effectiveSettings = resolveLocaleSettings(settings, locale)

    // i18n: resolve "i18n: <key>" reference strings inside the navigation
    // tree (sidebar groups, tab/anchor labels, etc.) against the loaded
    // translation catalogs for the current locale.
    const catalogs = (globalThis as any).__xydI18nTranslations as
        | Record<string, TranslationCatalog>
        | undefined
    const i18nState = (globalThis as any).__xydI18n as
        | { defaultLocale: string }
        | undefined
    if (catalogs && i18nState && locale && effectiveSettings.navigation) {
        // Deep-clone the navigation block so we don't mutate the cached
        // user settings (resolveI18nDeep mutates in place).
        const navClone = JSON.parse(JSON.stringify(effectiveSettings.navigation))
        effectiveSettings.navigation = resolveI18nDeep(
            navClone,
            locale,
            i18nState.defaultLocale,
            catalogs
        )
    }

    // sidebar-as-TOC: section pages are excluded from the real page mapping
    // (non-routable), but their titles still come from their own frontmatter —
    // merge their file map in for the lookup only (routing stays clean).
    const asTocPages = (globalThis as any).__xydAsTocPages as AsTocPagesLike | undefined

    let filteredNav = filterNavigation(effectiveSettings, slug)
    if (!frontmatters) {
        let fmMapping = pagePathMapping
        if (asTocPages) {
            fmMapping = { ...pagePathMapping }
            for (const host of Object.values(asTocPages.hosts)) {
                for (const s of host.sections) fmMapping[s.page] = s.file
            }
        }
        frontmatters = await pageFrontMatters(filteredNav, fmMapping) as MetadataMap

        // An asToc HOST is implied by the route, not declared as a page, so the
        // walk above never reaches it and its own frontmatter was dropped —
        // `layout`, `icon`, `maxTocDepth` and the SEO fields were all inert on
        // exactly the pages most likely to set them. Load it directly.
        for (const [hostSlug, host] of Object.entries(asTocPages?.hosts || {})) {
            if (!host.indexFile || frontmatters[hostSlug]) continue
            const hostMatter = await pageFrontMatters(
                [{ pages: [hostSlug] }] as Sidebar[],
                { ...fmMapping, [hostSlug]: host.indexFile },
            ) as MetadataMap
            if (hostMatter[hostSlug]) frontmatters[hostSlug] = hostMatter[hostSlug]
        }
    }

    const slugFrontmatter = frontmatters[slug] || null
    let navlinks: INavLinks | undefined = undefined

    const hiddenPages = Object.keys(frontmatters).reduce((acc, page) => {
        if (frontmatters[page].hidden) {
            acc[page] = true
        }

        return acc
    }, {})

    // Build breadcrumbs from the FULL navigation (not the route-filtered nav) so
    // the top-level tab/route segment (e.g. "Guides") is included. See ./breadcrumbs.
    const breadcrumbs = resolveBreadcrumbs(effectiveSettings.navigation, slug, frontmatters, hiddenPages)

    function mapItems(
        page: PageURL,
        currentNav: Sidebar,
        nav: Sidebar[]
    ) {
        if (!frontmatters) {
            console.error("frontmatters not found")
            return null
        }

        // Custom-component sidebar item: `{ component: "./path", fixed?, props? }`.
        // Carries the component path through to the renderer (resolved via the
        // user-components registry); no frontmatter/href to load.
        if (typeof page !== "string" && "component" in page) {
            // `component` is either a path string, or `{ import, props }`.
            // Normalize to a registry-key path + optional props for the renderer.
            const rawComponent = (page as any).component
            const componentPath = typeof rawComponent === "string" ? rawComponent : rawComponent?.import
            // Malformed (e.g. object form without `import`) → skip, don't emit a blank item.
            if (!componentPath) return null
            const componentProps = (rawComponent && typeof rawComponent === "object") ? rawComponent.props : undefined
            return {
                title: "",
                href: "",
                active: false,
                uniqIndex: uniqIndex++,
                component: componentPath,
                fixed: !!(page as any).fixed,
                componentProps,
            }
        }

        // `{ page, title }` — a page reference carrying its own label, for a route
        // with no markdown to take one from. A generated API reference is the case
        // that needs it: the route exists and renders, but there is no frontmatter,
        // so the sidebar row came out blank. Distinguished from a group by having
        // neither `group` nor `pages`.
        const isTitledPageRef = typeof page !== "string"
            && !("virtual" in page)
            && "page" in page
            && !("pages" in page)
            && !("group" in page)

        // `source` pages ({ page, source }) are normalized to { virtual, page }
        // at boot (plugin-docs normalizeSourcePages) — excluding them here is
        // for the TYPE narrowing (required `source` key), not a runtime path.
        if (typeof page !== "string" && !("virtual" in page) && !("source" in page) && !isTitledPageRef) {
            const items = page.pages
                ?.map((p) => mapItems(p, page, nav))
                ?.filter(Boolean)

            return {
                title: page.group,
                group: page.group === false ? false : undefined,
                href: "",
                active: false,
                uniqIndex: uniqIndex++,
                icon: page.icon,
                expanded: page.expanded || undefined,
                asToc: asTocOptions(page.asToc) || undefined,
                items,
            }
        }
        let pageName = ""
        if (typeof page === "string") {
            pageName = page
        } else {
            // `Sidebar.page` is optional, so a `{ page, title }` entry widens this
            // to string | undefined where the virtual-page form did not.
            pageName = page.page ?? ""
        }

        if (hiddenPages[pageName]) {
            return null
        }

        const matterTitle = frontmatters && frontmatters[pageName] && frontmatters[pageName].title
        // An explicit `title`/`icon` on the entry wins: they are the only way to
        // label a route that has no markdown behind it.
        const explicitTitle = typeof page !== "string" ? (page as any).title : undefined
        const explicitIcon = typeof page !== "string" ? (page as any).icon : undefined

        // One predicate, used both to pick the label and to decide whether it
        // outranks a frontmatter sidebarTitle below — a non-string `title` must not
        // suppress the sidebarTitle it is not replacing.
        const hasExplicitTitle = typeof explicitTitle === "string" && !!explicitTitle

        let title = ""

        if (hasExplicitTitle) {
            title = explicitTitle
        } else if (typeof matterTitle === "string") {
            title = matterTitle
        } else {
            // @ts-ignore
            title = matterTitle
        }

        if (!title) {
            console.debug(`⚠️ Title not found for page "${pageName}"`)
        }

        const meta = frontmatters[pageName]

        // sidebar-as-TOC section: not a routable page — the item links to the
        // host page + section anchor (scroll target), never triggers navlinks.
        const asTocEntry = asTocPages?.pages?.[pageName]

        // TODO: better data structures - for example flat array of filtered nav
        if (!asTocEntry && slugFrontmatter && (slugFrontmatter === meta)) {
            const nlinks = mapNavToLinks(pageName, currentNav, nav, frontmatters, hiddenPages)

            if (nlinks) {
                navlinks = nlinks
            }
        }

        return {
            title,
            href: asTocEntry
                ? `${asTocHostHref(asTocEntry.host)}#${asTocEntry.id}`
                : safePageLink(pageName),
            active: false,
            uniqIndex: uniqIndex++,
            // Same reason as `title` above: a route with no markdown has no
            // frontmatter to carry an icon, so the entry has to be able to.
            icon: explicitIcon || meta?.icon || "",
            // The renderer resolves `sidebarTitle || title`, so a frontmatter
            // sidebarTitle would silently outrank the entry's explicit title. An
            // explicit title IS the sidebar label — it has to win here, or a page
            // listed from two trees can never be labelled differently in each.
            sidebarTitle: hasExplicitTitle ? "" : (meta?.sidebarTitle || ""),
            url: meta?.url || "",
            asToc: asTocEntry
                ? { indicator: asTocEntry.indicator !== false, breadcrumbs: asTocEntry.breadcrumbs !== false }
                : undefined,
            pageMeta: meta || null,
        }
    }

    function sidebarItems(
        nav: Sidebar,
        pages: PageURL[],
    ) {
        const items = (pages?.map((p) => mapItems(p, nav, filteredNav)) || [])
            .filter(Boolean)

        return {
            group: nav.group,
            icon: nav?.icon,
            asToc: asTocOptions(nav.asToc) || undefined,
            // a top-level group folded behind a toggle on its header
            collapsed: nav.collapsed || undefined,
            items
        } as FwSidebarItemProps
    }

    const flatItems: string[] = []

    const groups = filteredNav
        .map((nav) => {
            if (typeof nav === "string") {
                flatItems.push(nav)

                return
            }

            // Pageless custom-component item at the top level of a route's pages
            // (`{ component, fixed?, props? }`). It has no `page`/`pages`, so it
            // must go through mapItems (which carries the component through) rather
            // than sidebarItems (which would drop it as an empty group).
            if (typeof nav !== "string" && "component" in nav) {
                const item = mapItems(nav, {} as Sidebar, filteredNav)
                return item ? ({ items: [item] } as FwSidebarItemProps) : undefined
            }

            // TODO: finish
            if (typeof nav !== "string" && "route" in nav) {
                if (nav.pages?.length) {
                    const items = (nav.pages?.map((p) => mapItems(p, nav, filteredNav)) || [])
                        .filter(Boolean)

                    return {
                        items
                    } as FwSidebarItemProps
                }

                return {
                    group: "",
                    items: [],
                    groupIndex: 0,
                } as FwSidebarItemProps
            }

            return sidebarItems(nav, nav.pages || [])
        }).filter(Boolean) as FwSidebarItemProps[] || []

    if (flatItems.length) {
        const items = sidebarItems({}, flatItems)
        if (items) {
            groups.unshift(items)
        }
    }

    // sidebar-as-TOC host page: flag the SSR metadata so themes hide the
    // right-hand TOC without a hydration flash (the composed page's compiled
    // frontmatter carries the same flag for the post-mount metadata source).
    const isAsTocHost = !!asTocPages?.hosts?.[slug?.replace(/^\//, "") || "index"]

    return {
        groups,
        breadcrumbs,
        navlinks,
        hiddenPages,
        metadata: isAsTocHost
            ? { ...(slugFrontmatter || {} as Metadata), asTocHost: true }
            : slugFrontmatter
    }
}

// Minimal structural view of globalThis.__xydAsTocPages (owned by
// @xyd-js/plugin-docs — read through the global to avoid a framework →
// plugin-docs dependency).
interface AsTocPagesLike {
    hosts: Record<string, { indexFile: string, sections: Array<{ page: string, file: string, id: string }> }>
    pages: Record<string, { host: string, id: string, indicator?: boolean, breadcrumbs?: boolean }>
}

/** Host slug → the URL it serves at ("index" → "/", "docs" → "/docs"). */
function asTocHostHref(host: string): string {
    if (host === "index") return "/"
    if (host.endsWith("/index")) return safePageLink(host.slice(0, -"/index".length))
    return safePageLink(host)
}

function filterNavigation(settings: Settings, slug: string): Sidebar[] {
    const sidebarItems: Sidebar[] = []

    let multiSidebarMatch: SidebarRoute | null = null
    let foundRoute = false

    function findRoute(sidebar: Sidebar | SidebarRoute | string) {
        if (typeof sidebar === "string") {
            return
        }

        if ("route" in sidebar) {
            const sideMatch = normalizeHref(sidebar.route)
            const normalizeSlug = normalizeHref(slug)

            if (isRoutePrefix(normalizeSlug, sideMatch)) {
                if (multiSidebarMatch) {
                    const findByMatchLvl = multiSidebarMatch.route.split("/").length
                    const urlMatchLvl = sideMatch.split("/").length

                    if (urlMatchLvl > findByMatchLvl) {
                        if (!foundRoute) {
                            foundRoute = true
                            sidebarItems.length = 0
                        }

                        multiSidebarMatch = sidebar
                    }
                } else {
                    if (!foundRoute) {
                        foundRoute = true
                        sidebarItems.length = 0
                    }

                    multiSidebarMatch = sidebar
                }
            }

            if ("pages" in sidebar && sidebar.pages?.length) {
                for (const page of sidebar.pages) {
                    findRoute(page)
                }
            }
        }

        return
    }

    // First pass: find if current route matches any route-based navigation
    settings?.navigation?.sidebar?.forEach(sidebar => {
        if (typeof sidebar !== "string" && "route" in sidebar) {
            findRoute(sidebar)
        }
    })

    // If current route matches a route-based navigation, only process that
    if (foundRoute && multiSidebarMatch != null) {
        const side = multiSidebarMatch as SidebarRoute
        sidebarItems.push(...(side?.pages || []))
        return sidebarItems
    }

    // Otherwise, process flat pages and regular sidebar items
    const flatPages: string[] = []
    
    settings?.navigation?.sidebar?.forEach(sidebar => {
        if (typeof sidebar === "string") {
            flatPages.push(sidebar)
        } else if (!("route" in sidebar)) {
            sidebarItems.push(sidebar)
        }
        // Skip route-based items if they don't match current route
    })

    // Handle flat pages if we have any
    if (flatPages.length > 0) {
        sidebarItems.push({
            pages: flatPages
        })
    }

    return sidebarItems
}

// TODO: rename this because it's no longer 'navigation' because it returns breadcrumbs, sidebar and nextlinks props
// TODO: breadcrumbs and frontmatters as content plugins?
// TODO: idea - calculate breadcrumbs and navlinks near server-side component?

function normalizeHrefCheck(first: string, second: string) {
    if (first.startsWith("/")) {
        first = first.slice(1)
    }

    if (second.startsWith("/")) {
        second = second.slice(1)
    }

    return first === second
}

function normalizeHref(href: string) {
    if (href.startsWith("/")) {
        return href
    }

    return `/${href}`
}

/**
 * A page's link in the sidebar, the previous / next links and an asToc host:
 * the root page (`index`) is the site's root `/`, as a tab's link has it
 * (`pageLink`); any other page is its path. Before, `index` linked to `/index`,
 * which is never the current path, so its row never showed as the current one.
 */
export function safePageLink(page: string): string {
    if (page === "index" || page === "/index") return "/"
    return page?.startsWith("/") ? page : `/${page}`
}

// TODO: support next-prev for different 'groups' levels
function mapNavToLinks(
    page: string,
    currentNav: Sidebar,
    nav: Sidebar[],
    frontmatters: MetadataMap,
    hiddenPages: { [key: string]: boolean }
): INavLinks | undefined {
    // Flatten all pages from all groups to find the sequence
    const allPages: Array<{ page: string, group: string, groupIndex: number, pageIndex: number }> = []

    nav.forEach((group, groupIndex) => {
        if (typeof group === "string") {
            allPages.push({
                page: group,
                group: "",
                groupIndex,
                pageIndex: groupIndex,
            })
            return
        }
        // sidebar-as-TOC group: its pages are sections of the host page, not
        // navigable routes — never part of the prev/next sequence.
        if (asTocEnabled(group.asToc)) {
            return
        }
        if (group.pages) {
            group.pages.forEach((pageItem, pageIndex) => {
                let pageName = ""
                if (typeof pageItem === "string") {
                    pageName = pageItem
                } else if ("virtual" in pageItem) {
                    pageName = pageItem.page
                } else if ("pages" in pageItem) {
                    // Nested asToc group → sections, not pages (see above).
                    if (asTocEnabled((pageItem as Sidebar).asToc)) {
                        return
                    }
                    // This is a nested Sidebar, use BFS to resolve all pages
                    const resolvedPages = findResolvedPagesBFS(pageItem)
                    if (resolvedPages.length > 0) {
                        // Add all resolved pages to the allPages array
                        resolvedPages.forEach((resolvedPage, resolvedIndex) => {
                            if (!hiddenPages[resolvedPage]) {
                                allPages.push({
                                    page: resolvedPage,
                                    group: group.group || "",
                                    groupIndex,
                                    pageIndex: pageIndex + resolvedIndex
                                })
                            }
                        })
                        // Skip adding the original nested sidebar since we've added all its resolved pages
                        return
                    }
                } else if ("page" in pageItem && typeof pageItem === "object") {
                    // This is a VirtualPage object with page property
                    pageName = (pageItem as { page: string }).page
                }

                if (pageName && !hiddenPages[pageName]) {
                    allPages.push({
                        page: pageName,
                        group: group.group || "",
                        groupIndex,
                        pageIndex
                    })
                }
            })
        }
    })

    // Find current page in the flattened list
    const currentPageIndex = allPages.findIndex(p => p.page === page)

    if (currentPageIndex === -1) {
        return undefined
    }

    // Get previous and next pages
    const prevPage = allPages[currentPageIndex - 1]
    const nextPage = allPages[currentPageIndex + 1]

    let prevLink
    let nextLink

    if (prevPage) {
        const prevTitle = frontmatters[prevPage.page]?.title || prevPage.page
        if (typeof prevTitle === "string") {
            prevLink = {
                title: prevTitle,
                href: safePageLink(prevPage.page),
            }
        }
    }

    if (nextPage) {
        const nextTitle = frontmatters[nextPage.page]?.title || nextPage.page
        if (typeof nextTitle === "string") {
            nextLink = {
                title: nextTitle,
                href: safePageLink(nextPage.page),
            }
        }
    }

    return {
        prev: prevLink || undefined,
        next: nextLink || undefined,
    }
}


// BFS algorithm to resolve all pages in a nested Sidebar structure
function findResolvedPagesBFS(sidebar: Sidebar): string[] {
    if (!sidebar.pages || sidebar.pages.length === 0) {
        return []
    }

    const resolvedPages: string[] = []
    const queue: PageURL[] = [...sidebar.pages]

    while (queue.length > 0) {
        const current = queue.shift()!

        if (typeof current === "string") {
            resolvedPages.push(current)
        } else if ("virtual" in current) {
            resolvedPages.push(current.page)
        } else if ("page" in current && typeof current === "object") {
            resolvedPages.push((current as { page: string }).page)
        } else if ("pages" in current && current.pages) {
            // asToc subtrees are non-navigable — never resolved as pages.
            if (asTocEnabled((current as Sidebar).asToc)) continue
            // Add all pages from this nested sidebar to the queue
            queue.push(...current.pages)
        }
    }

    return resolvedPages
}

// In i18n mode, resolve the right per-language navigation block for the
// current locale and present it as the effective `navigation.sidebar`/
// `tabs`/etc. so the rest of mapSettingsToProps stays locale-unaware.
//
// Sidebar pages and route strings inside `navigation.languages[].sidebar`
// are pre-prefixed with the locale code by pluginDocs at boot, so the slug
// passed in here matches the prefixed sidebar without further translation.
//
// If the language entry has `overrides` (either declared in docs.json or
// extracted from `$`-prefixed catalog keys at boot), they are deep-merged
// on top of the result so any settings field — components, theme, seo,
// etc. — can vary per locale.
// resolveLocaleSettings, applyOverrides, expandDotKeys live in a
// client-safe file (./locale) so they can be imported from the Layout
// component without dragging in @xyd-js/content (which is server-only).
export { resolveLocaleSettings, applyOverrides, expandDotKeys } from "./locale"