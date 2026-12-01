import { useEffect, useMemo, useState } from "react";
import {
    Outlet,
    useLoaderData,
    useLocation,
    useNavigate,
    useNavigation,
    useMatches
} from "react-router";

import { UXNode } from "openux-js";

import { mapSettingsToProps } from "@xyd-js/framework/hydration";
// Client-safe import: doesn't drag in server-only @xyd-js/content via
// the main hydration bundle. Safe to call from the React Layout
// component that runs both SSR and on the client.
import { resolveLocaleSettings } from "@xyd-js/framework/hydration/locale";

import type { Metadata, MetadataMap, Settings, Theme as ThemeSettings } from "@xyd-js/core";
import { isReferencePage, resolveApiSdkConfig, API_SDK_LANGUAGES, API_SDK_HTTP_LANGUAGE } from "@xyd-js/core";
import type { INavLinks, IBreadcrumb } from "@xyd-js/ui";
import { Framework, FwContextControls, FwLink, FwLogo, FwLocaleSwitcher, FwSegmentLogoTrailing, useSettings, type FwSidebarItemProps, type IFrameworkI18n } from "@xyd-js/framework/react";
import { ReactContent } from "@xyd-js/components/content";
import { Atlas, AtlasContext, SdkLanguageProvider, type VariantToggleConfig } from "@xyd-js/atlas";
import AtlasXydPlugin from "@xyd-js/atlas/xydPlugin";

import { Surfaces, SurfaceTarget, pageMetaLayout } from "@xyd-js/framework";
import { Composer } from "@xyd-js/composer";
import { Analytics, useAnalytics } from "@xyd-js/analytics";
// @ts-ignore
import { iconSet } from 'virtual:xyd-icon-set';

// @ts-ignore
import virtualSettings from "virtual:xyd-settings";
// @ts-ignore
const { settings: getSettings, settingsClone, userPreferences, userHooks } = virtualSettings

// const settings = globalThis.__xydSettings
import Theme from "virtual:xyd-theme";
// @ts-ignore
import { loadProvider } from 'virtual:xyd-analytics-providers'

// @ts-ignore
import "virtual:xyd-theme/index.css"
import "virtual:xyd-theme-override/index.css"
import 'katex/dist/katex.min.css'

// @ts-ignore
import { components as userComponents } from 'virtual:xyd-user-components';

import { PageContext } from "./context";
import React from "react";

import { markdownPlugins } from "@xyd-js/content/md";
import { ContentFS } from "@xyd-js/content";
import { Icon, IconProvider } from "@xyd-js/components/writer";
import { CoderProvider } from "@xyd-js/components/coder";
import { SearchButton } from "@xyd-js/components/system"

// Access control: conditionally import virtual modules
let accessControlSettings: { accessControlConfig: any; accessMap: Record<string, string> } | null = null;
let AccessControlGuard: React.ComponentType<any> | null = null;
try {
    // @ts-ignore
    accessControlSettings = await import("virtual:xyd-access-control-settings");
    // @ts-ignore
    const guardModule = await import("virtual:xyd-access-control-guard");
    AccessControlGuard = guardModule.AuthGuard;
} catch {
    // Access control not configured - no-op
}

// Expose access control settings on globalThis so DocsPage can check access
// synchronously before rendering content (prevents flash of protected content)
if (accessControlSettings) {
    (globalThis as any).__xydAccessControlSettings = accessControlSettings
}

globalThis.__xydSettings = getSettings
globalThis.__xydSettingsClone = settingsClone
globalThis.__xydUserComponents = userComponents // Add user components to global scope TODO: problematic
globalThis.__xydUserPreferences = userPreferences
globalThis.__xydUserHooks = userHooks

const settings = globalThis.__xydSettings as Settings

// console.log(JSON.stringify(settings?.navigation?.sidebar, null, 2), "settings?.navigation?.sidebar")

const surfaces = new Surfaces()
const atlasXyd = AtlasXydPlugin()(settings) // TODO: in the future via standard plugin API
// the atlas's sidebar parts (an API page's method: a badge or an icon), each on its surface
for (const custom of Object.values((atlasXyd as any)?.customComponents || {}) as any[]) {
    surfaces.define(custom.surface, custom.component)
}

// i18n: auto-register the built-in locale switcher on `nav.right` when
// navigation.languages[] is configured. Themes can override by registering
// their own component on the same surface.
//
// Read from settings (available both server-side and client-side via the
// virtual:xyd-settings bundle), NOT from globalThis.__xydI18n which is
// only populated server-side at appInit time.
if (settings?.navigation?.languages?.length) {
    surfaces.define(
        "nav.right",
        FwLocaleSwitcher as any,
        { append: true }
    )
}

// `logoTrailing` segments render after the logo via this surface (hosted by
// FwLogo). The component self-gates (null unless a logoTrailing segment matches),
// so registering unconditionally is safe.
surfaces.define(SurfaceTarget.LogoTrailing, <FwSegmentLogoTrailing />)

const reactContent = new ReactContent(settings, {
    Link: FwLink,
    components: {
        Atlas,
    },
    useLocation, // // TODO: !!!! BETTER API !!!!!
    useNavigate,
    useNavigation
})
globalThis.__xydThemeSettings = settings?.theme
globalThis.__xydNavigation = settings?.navigation
globalThis.__xydWebeditor = settings?.webeditor
globalThis.__xydReactContent = reactContent
globalThis.__xydSurfaces = surfaces

const theme = new Theme()
//@ts-ignore TODO: in the future better api like PageLoad interface or something like that
if (theme.mergeUserAppearance) {
    // its needed after user declaration
    //@ts-ignore
    theme.mergeUserAppearance()
}

if (
    settings?.theme?.appearance?.sidebar?.scrollbar === "secondary"
) {
    import("@xyd-js/themes/decorators/sidebar-scroll.css").catch(() => {
        // Ignore CSS import errors during development
    });
}

const { Layout: BaseThemeLayout } = theme

interface LoaderData {
    sidebarGroups: FwSidebarItemProps[]
    breadcrumbs: IBreadcrumb[],
    toc: MetadataMap,
    slug: string
    metadata: Metadata | null
    navlinks?: INavLinks,
    bannerContentCode?: string
    protectedPage?: boolean
    locale?: string
}

export async function loader({ request }: { request: any }) {
    globalThis.__xydFrontmatterNotExists = {}

    new Composer() // TODO: better API

    const { slug: rawSlug, locale } = getPathname(request.url || "index", settings?.advanced?.basename)
    const slug = rawSlug || "index"

    // Apply per-locale settings overrides (catalog $-keys + declared
    // navigation.languages[].overrides) so downstream rendering — banner
    // content compilation, FrameworkContext, layout components — all see
    // the locale-effective settings instead of the raw root settings.
    const effectiveSettings = locale ? resolveLocaleSettings(settings, locale) : settings

    const {
        groups: sidebarGroups,
        breadcrumbs,
        navlinks,
        metadata
    } = await mapSettingsToProps(
        settings,
        globalThis.__xydPagePathMapping,
        slug,
        undefined,
        locale,
    )

    let bannerContentCode = ""

    const mdPlugins = await markdownPlugins({
        maxDepth: metadata?.maxTocDepth || settings?.theme?.writer?.maxTocDepth || 2,
    }, settings)

    const remarkPlugins = [
        ...mdPlugins.remarkPlugins,
    ]
    const rehypePlugins = [
        ...mdPlugins.rehypePlugins
    ]

    if (globalThis.__xydUserMarkdownPlugins?.remark?.length) {
        remarkPlugins.push(
            globalThis.__xydUserMarkdownPlugins?.remark
        )
    }
    if (globalThis.__xydUserMarkdownPlugins?.rehype?.length) {
        rehypePlugins.push(
            globalThis.__xydUserMarkdownPlugins?.rehype
        )
    }

    const contentFs = new ContentFS(
        settings,
        remarkPlugins,
        rehypePlugins,
        mdPlugins.recmaPlugins,
        globalThis?.__xydUserMarkdownPlugins?.remarkRehypeHandlers || {}
    )

    if (effectiveSettings?.components?.banner?.content && typeof effectiveSettings?.components?.banner?.content === "string") {
        bannerContentCode = await contentFs.compileContent(
            effectiveSettings.components.banner.content,
        )
    }

    // TODO: IN THE FUTURE BETTER API
    const layout = pageMetaLayout(metadata)
    if (metadata && layout) {
        metadata.layout = layout
    }

    // Access control: filter sidebar based on auth state and user groups
    const accessMap: Record<string, string> | undefined = (globalThis as any).__xydAccessMap
    let filteredSidebarGroups = sidebarGroups
    let protectedPage = false

    if (accessMap) {
        const cookieName = settings?.accessControl?.session?.cookieName || "xyd-auth-token"
        const groupsClaim = (settings?.accessControl?.provider as any)?.groupsClaim || "groups"
        const cookieHeader = request?.headers?.get?.("cookie") || ""
        const isBypassed = process.env.XYD_AUTH_BYPASS === "1" || process.env.XYD_AUTH_BYPASS === "true"

        // Extract auth token from cookie and decode user groups
        let isAuthenticated = false
        let userGroups: string[] = []

        if (isBypassed) {
            isAuthenticated = true
            userGroups = ["*"] // bypass = access all
        } else {
            const cookieMatch = cookieHeader.match(new RegExp(`${cookieName}=([^;]+)`))
            if (cookieMatch) {
                isAuthenticated = true
                try {
                    const payload = JSON.parse(atob(cookieMatch[1].split(".")[1]))
                    userGroups = payload[groupsClaim] || []
                } catch {}
            }
        }

        // Check if current page is protected and user is not authenticated.
        // Skip when deploy platform is configured — server handles protection,
        // so the full layout should always render.
        const hasDeploy = !!settings?.accessControl?.deploy
        if (!hasDeploy) {
            const slugWithSlash = slug.startsWith("/") ? slug : `/${slug}`
            const pageAccess = accessMap[slugWithSlash] || accessMap[slug]
            if (pageAccess && pageAccess !== "public" && !isAuthenticated) {
                protectedPage = true
            }
        }

        // Filter sidebar: when deploy platform is configured, show all items (server controls access).
        // Otherwise, filter based on user's auth state and groups.
        filteredSidebarGroups = hasDeploy ? sidebarGroups : sidebarGroups
            .map(group => ({
                ...group,
                items: (group.items || []).filter(item => {
                    if (!item.href) return true
                    const href = item.href.startsWith("/") ? item.href : `/${item.href}`
                    const access = accessMap[href] || accessMap[item.href]
                    if (!access || access === "public") return true
                    if (!isAuthenticated) return false
                    if (access === "authenticated") return true
                    if (userGroups.includes("*")) return true // bypass
                    const requiredGroups = access.split(",")
                    return requiredGroups.some(g => userGroups.includes(g))
                })
            }))
            .filter(group => group.items.length > 0)
    }

    return {
        sidebarGroups: filteredSidebarGroups,
        breadcrumbs,
        navlinks,
        slug,
        metadata,
        bannerContentCode,
        protectedPage,
        locale,
    } as LoaderData
}

export default function Layout() {
    const loaderData = useLoaderData<LoaderData>()

    // Protected page: render minimal shell during SSR/pre-render.
    // After hydration, if the user is authenticated, re-render with full layout.
    const [clientAuth, setClientAuth] = useState(false)
    useEffect(() => {
        if (loaderData.protectedPage && (window as any).__xydAuthState?.authenticated) {
            setClientAuth(true)
        }
    }, [loaderData.protectedPage])

    if (loaderData.protectedPage && !clientAuth) {
        return <Outlet />
    }

    const matches = useMatches()

    let lastMatchId = matches[matches.length - 1]?.id || null

    // TODO: better solution in the future
    if (lastMatchId && lastMatchId.includes(".xyd")) {
        lastMatchId = ""
    }
    let atlasVariantToggles: VariantToggleConfig[] = [];

    // SDK-native docs: the uniform preset stamps `metadata.sdkLanguages` for
    // sdk-enabled sources (`sdk` config or a spec-carried x-sdk) — the layout
    // cannot inspect the spec, so the frontmatter is the signal. Fallback:
    // match `metadata.openapi` ("<abs spec path>#<region>") against
    // `api.openapi[..].sdk` — covers hand-authored composed pages. When
    // enabled, the page gets the page-wide language switcher (SDK types +
    // signatures + usage samples, with the raw-HTTP/cURL view as "shell").
    let sdkCfg: { languages: string[]; defaultLanguage: string } | null = null
    const metaSdkLangs = loaderData.metadata?.sdkLanguages
    if (Array.isArray(metaSdkLangs) && metaSdkLangs.length) {
        sdkCfg = { languages: metaSdkLangs, defaultLanguage: API_SDK_HTTP_LANGUAGE }
    } else if (typeof loaderData.metadata?.openapi === "string") {
        const raw = loaderData.metadata.openapi
        const hashAt = raw.indexOf("#")
        sdkCfg = resolveApiSdkConfig(settings?.api?.openapi, hashAt === -1 ? raw : raw.slice(0, hashAt))
    }

    // TODO: BETTER HANDLE THAT
    if (loaderData.metadata?.openapi) {
        atlasVariantToggles = [
            { key: "status", defaultValue: "200" },
            { key: "contentType", defaultValue: "application/json" },
            ...(sdkCfg ? [{ key: "sdkLang", defaultValue: sdkCfg.defaultLanguage }] : [])
        ];
    } else {
        atlasVariantToggles = [
            { key: "symbolName", defaultValue: "" }
        ];
    }

    let bannerContent: any = null
    // TODO: !!!! BETTER API !!!!
    if (loaderData.bannerContentCode) {
        const content = mdxContent(loaderData.bannerContentCode)
        const BannerContent = MemoMDXComponent(content.component)

        bannerContent = function () {
            return <BannerContent components={theme.reactContentComponents()} />
        }
    }

    // Apply per-locale settings overrides so `useSettings()` returns the
    // locale-effective settings (banner.icon/label, components.footer.*,
    // theme overrides, etc.) for the active locale.
    const effectiveSettings = loaderData.locale
        ? resolveLocaleSettings(settings, loaderData.locale)
        : settings

    // TODO: !!! IT SHOULD BE globalThis.__xydCustomUserComponents !!!
    const userComponents = (globalThis.__xydUserComponents || []).reduce((acc, component) => {
        acc[component.name] = component.component;
        return acc;
    }, {});

    const appTree = (
        <Analytics settings={settings} loader={loadProvider}>
            <IconProvider value={{
                iconSet: iconSet
            }}>
                {/* TOOD: better solution for roto ux node cuz for example in user components then its not defined but neede to use analyitcs hooks (but should be optional?) */}
                <UXNode
                    name="Framework"
                    props={{
                        location: "",
                    }}
                >
                    <Framework
                        settings={effectiveSettings || globalThis.__xydSettings}
                        sidebarGroups={loaderData.sidebarGroups || []}
                        metadata={loaderData.metadata || {}}
                        surfaces={surfaces}
                        BannerContent={bannerContent}
                        components={{
                            Search: SearchButton,
                            Logo: FwLogo,
                            ...userComponents
                        }}
                        i18n={buildFrameworkI18n(loaderData.locale)}
                    >
                        <AtlasContext
                            value={{
                                Link: FwLink,
                                syntaxHighlight: settings?.theme?.coder?.syntaxHighlight || null,
                                // The base of the page's schema links: the
                                // preset-stamped prefix of its API reference (""
                                // at the root); the route match id only for a
                                // page without one.
                                baseMatch: typeof loaderData.metadata?.baseMatch === "string"
                                    ? loaderData.metadata.baseMatch
                                    : (lastMatchId || ""),
                                variantToggles: atlasVariantToggles,
                                // atlas.responses / atlas.contentTypes: the examples'
                                // status picker and when a content-type switch shows
                                responses: settings?.atlas?.responses,
                                contentTypes: settings?.atlas?.contentTypes,
                                // a reference page's header controls sit on its title's line
                                titleActions: isReferencePage(loaderData.metadata)
                                    ? <FwContextControls appearance="header" placement="title" />
                                    : undefined,
                                ...(sdkCfg ? {
                                    // 7 switcher entries (6 SDKs + cURL) don't fit a tab
                                    // row — the dropdown is the apitoolchain-proven UI.
                                    codeSample: { languageSwitcher: "dropdown" as const, languageIcons: true },
                                    sdkTypes: {
                                        enabled: true,
                                        languages: sdkCfg.languages.map(id =>
                                            API_SDK_LANGUAGES.find(l => l.language === id)
                                                ?? { language: id, title: id }),
                                        defaultLanguage: sdkCfg.defaultLanguage,
                                    },
                                } : {})
                            }}
                        >
                            <CoderProvider lines={settings?.theme?.coder?.lines} scroll={settings?.theme?.coder?.scroll}>
                                {/* SDK pages only: mounting the provider unconditionally would
                                    flip every CodeSample site-wide into controlled mode. */}
                                <MaybeSdkLanguage sdkCfg={sdkCfg}>
                                    <BaseThemeLayout>
                                        <PageContext value={{ theme }}>
                                            <PostLayout>
                                                <Outlet />
                                            </PostLayout>
                                        </PageContext>
                                    </BaseThemeLayout>
                                </MaybeSdkLanguage>
                            </CoderProvider>
                        </AtlasContext>
                    </Framework>
                </UXNode>

            </IconProvider>
        </Analytics>
    )

    // Wrap with AuthGuard when access control is configured
    if (accessControlSettings && AccessControlGuard) {
        return <AccessControlGuard
            accessMap={accessControlSettings.accessMap}
            config={accessControlSettings.accessControlConfig}
        >
            {appTree}
        </AccessControlGuard>
    }

    return <>{appTree}</>
}

/** Wraps SDK-enabled API pages in the page-wide language provider (choice
 *  persisted; the allow-list drops a stored language the config no longer
 *  offers). Non-sdk pages render children untouched. */
function MaybeSdkLanguage({ sdkCfg, children }: {
    sdkCfg: { languages: string[]; defaultLanguage: string } | null,
    children: React.ReactNode,
}) {
    if (!sdkCfg) {
        return <>{children}</>
    }
    return <SdkLanguageProvider
        defaultLanguage={sdkCfg.defaultLanguage}
        storageKey="xyd:sdk-language"
        languages={[...sdkCfg.languages, "shell", "curl"]}
    >
        {children}
    </SdkLanguageProvider>
}

function PostLayout({ children }: { children: React.ReactNode }) {
    const analytics = useAnalytics()

    useEffect(() => {
        // @ts-ignore
        window.analytics = analytics
    }, [])

    return children
}

// Derive the IFrameworkI18n payload passed into <Framework />. Reads from
// settings.navigation.languages[] so this works both server-side (where
// globalThis.__xydI18n exists) and inside the client bundle (where settings
// are baked into virtual:xyd-settings).
function buildFrameworkI18n(currentLocale?: string): IFrameworkI18n | undefined {
    const langs = settings?.navigation?.languages
    if (!langs || langs.length === 0) return undefined
    const explicit = settings.i18n?.defaultLocale
    const flagged = langs.find(l => l.default)?.language
    const defaultLocale = explicit ?? flagged ?? langs[0].language
    const byLocale: Record<string, any> = {}
    for (const l of langs) byLocale[l.language] = l
    const catalogs = ((globalThis as any).__xydI18nTranslations || {}) as Record<string, any>
    return {
        currentLocale: currentLocale || defaultLocale,
        defaultLocale,
        locales: langs.map(l => ({ code: l.language, name: l.name })),
        byLocale,
        catalogs,
    }
}

function getPathname(url: string, basename?: string): { slug: string, locale: string } {
    // See xyd-plugin-docs/src/pages/page.tsx#getPathname — slug is
    // pre-prefixed with locale (e.g. "pl/docs/intro") in i18n mode.
    const i18n = (globalThis as any).__xydI18n as
        | { defaultLocale: string; locales: string[] }
        | undefined;
    const parsedUrl = new URL(url);
    let pathname = parsedUrl.pathname;

    if (basename && basename !== "/" && pathname.startsWith(basename)) {
        pathname = pathname.slice(basename.length);
    }
    if (!pathname.startsWith("/")) {
        pathname = "/" + pathname;
    }

    const slug = pathname.replace(/^\//, '');
    let locale = i18n?.defaultLocale ?? "";
    if (i18n) {
        const seg = slug.split("/")[0];
        if (seg && i18n.locales.includes(seg) && seg !== i18n.defaultLocale) {
            locale = seg;
        }
    }
    return { slug, locale };
}


// TODO: move to content?
function mdxExport(code: string) {
    // Create a wrapper around React.createElement that adds keys to elements in lists
    const scope = {
        Fragment: React.Fragment,
        jsxs: createElementWithKeys,
        jsx: createElementWithKeys,
        jsxDEV: createElementWithKeys,
    }
    const fn = new Function(...Object.keys(scope), code)

    return fn(scope)
}


// // TODO: move to content?
function mdxContent(code: string) {
    const content = mdxExport(code) // TODO: fix any
    if (!mdxExport) {
        return {}
    }

    return {
        component: content?.default,
    }
}

const createElementWithKeys = (type: any, props: any) => {
    // Process children to add keys to all elements
    const processChildren = (childrenArray: any[]): any[] => {
        return childrenArray.map((child, index) => {
            // If the child is a React element and doesn't have a key, add one
            if (React.isValidElement(child) && !child.key) {
                return React.cloneElement(child, { key: `mdx-${index}` });
            }
            // If the child is an array, process it recursively
            if (Array.isArray(child)) {
                return processChildren(child);
            }
            return child;
        });
    };

    // Handle both cases: children as separate args or as props.children
    let processedChildren;

    if (props && props.children) {
        if (Array.isArray(props.children)) {
            processedChildren = processChildren(props.children);
        } else if (React.isValidElement(props.children) && !props.children.key) {
            // Single child without key
            processedChildren = React.cloneElement(props.children, { key: 'mdx-child' });
        } else {
            // Single child with key or non-React element
            processedChildren = props.children;
        }
    } else {
        processedChildren = [];
    }

    // Create the element with processed children
    return React.createElement(type, {
        ...props,
        children: processedChildren
    });
};

function MemoMDXComponent(codeComponent: any) {
    return useMemo(
        () => codeComponent ? codeComponent : null,
        [codeComponent]
    )
}
