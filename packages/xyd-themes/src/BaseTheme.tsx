import * as React from 'react'
import { useEffect } from 'react'
import { useLocation, useMatches } from 'react-router'
import GitHubButton from 'react-github-btn'
import { UXNode } from "openux-js";

import {
    TocCard,
    Text,
    VideoGuide,
    useColorScheme,
    IconSocial,
    IconSocialProps,
    Icon,
    Button,
    NavLinks,
} from '@xyd-js/components/writer';
import { ContentDecorator } from "@xyd-js/components/content";
import {
    LayoutPrimary
} from "@xyd-js/components/layouts";
import { Footer } from "@xyd-js/components/system";

import {
    FwNav,
    FwNavLinks,
    FwToc,
    FwSubNav,
    FwSidebar,
    FwJsonComponent,
    FwLogo,

    useMatchedSubNav,
    useActiveRoute,
    useActivePageRoute,
    useMetadata,
    useSettings,
    FwBanner,
    useAppearance,
    useContentComponent,
    useContentOriginal,
    FwCopyPage,
    FwBreadcrumbs,
    useEditLink,
    useActiveLogoTrailingItem,
    FwContextControls,
} from "@xyd-js/framework/react";

import { Theme } from "./Theme";
import { Metadata, isReferencePage } from '@xyd-js/core';
import { useRef } from 'react';
import { useUXEvents } from '@xyd-js/analytics';
import { useUXUnreachableElementTracker } from "@xyd-js/components/uxsdk";
import { Nav } from '@xyd-js/ui';

export class BaseTheme extends Theme {
    constructor() {
        super()

        this.Page = this.Page.bind(this)
        this.Layout = this.Layout.bind(this)
        this.Navbar = this.Navbar.bind(this)
        this.Sidebar = this.Sidebar.bind(this)
        this.Content = this.Content.bind(this)
        this.ContentSecondary = this.ContentSecondary.bind(this)
        this.ContentNav = this.ContentNav.bind(this)
        this.TocTop = this.TocTop.bind(this)
        this.TocBottom = this.TocBottom.bind(this)
        this.PageFooter = this.PageFooter.bind(this)
        this.Footer = this.Footer.bind(this)
        this.Breadcrumbs = this.Breadcrumbs.bind(this)
        this.NavLinks = this.NavLinks.bind(this)
    }

    // public reactContentComponents(): { [component: string]: (props: any) => React.JSX.Element | null } {
    //     return this.reactContent.components()
    // }

    public reactContentComponents(): { [component: string]: (props: any) => React.JSX.Element | null } {
        const meta = useMetadata()
        const appearance = useAppearance()
        const contentDecorator = appearance?.content?.contentDecorator

        if (contentDecorator === "secondary") {
            if (isDefaultContent(meta)) {
                return this.reactContent.components()
            }

            return {
                ...this.reactContent.components(),
                h1: () => null,
                Subtitle: () => null,
            }
        }

        return this.reactContent.components()
    }

    // TODO: rename and better cuz its only for fixing react-components in secondary content cuz it apply to non original content
    public reactFileComponents(): { [component: string]: (props: any) => React.JSX.Element | null } | false {
        const appearance = useAppearance()
        const contentDecorator = appearance?.content?.contentDecorator

        if (contentDecorator === "secondary") {
            return false
        }

        return {}
    }

    public Layout({ children }: { children: React.ReactNode }) {
        const {
            Navbar: $Navbar,
            Sidebar: $Sidebar,
            Footer: $Footer,
            SubNav: $SubNav,
        } = this

        const location = useLocation()
        const matchedSubNav = useMatchedSubNav()
        const matchActivePageRout = useActivePageRoute(true)
        const activeRoute = useActiveRoute()
        const meta = useMetadata()
        const appearance = useAppearance()
        const activeProduct = useActiveLogoTrailingItem()
        const isPage = meta?.layout === "page"

        const hideSidebar = this.useHideSidebar()
        const subheader = matchedSubNav && !isPage ? <$SubNav /> : null
        const sidebar = <$Sidebar />

        const banner = appearance?.banner?.fixed ? <FwBanner /> : null

        const id = activeRoute?.id || matchActivePageRout?.id || undefined

        // Per-product accent (opt-in): when the active `logoTrailing` product
        // declares a `color`, drive `--theme-color-primary` from it so the whole
        // accent (links, sidebar/toc active) recolors per product. Baked into the
        // SSR HTML per route (flash-free); no-op when no product declares a color.
        //
        // The var must be set at :ROOT (a <style> tag), not only inline on the
        // layout host: custom properties resolve where they are DECLARED, and both
        // `--color-primary` AND its derived tokens (--xyd-sidebar-item-color--active,
        // …) are declared at :root — an inline var lower in the tree can never
        // reach those chains. The inline style is kept as a secondary hook
        // (tokens.css re-declares --color-primary on the host off of it).
        const accentColor = safeCssColor(activeProduct?.color)
        const accentStyle = accentColor
            ? ({ "--theme-color-primary": accentColor } as React.CSSProperties)
            : undefined

        return <UXNode name="BaseTheme.Layout" props={{}}>
            {accentColor && <style>{`:root{--theme-color-primary:${accentColor};}`}</style>}
            <LayoutPrimary
                subheader={!!subheader}
                layout={meta?.layout}
                scrollKey={location.pathname}
                id={id}
                style={accentStyle}
            >
                <LayoutPrimary.Header
                    banner={banner}
                    header={<$Navbar />}
                    subheader={subheader}
                />
                <LayoutPrimary.MobileAside
                    aside={sidebar}
                />

                <main part="main">
                    {hideSidebar ? null : <aside part="sidebar">
                        {sidebar}
                    </aside>}

                    {children}
                </main>

                {appearance?.footer?.surface !== "page" ? <$Footer /> : null}
            </LayoutPrimary>
        </UXNode>
    }

    public Page({ children }: { children: React.ReactNode }) {
        const {
            Content: $Content,
            ContentNav: $ContentNav,
            PageFooter: $PageFooter,
            Footer: $Footer,
        } = this

        const hideToc = this.useHideToc()
        const appearance = useAppearance()
        const meta = useMetadata()

        let contentNav = hideToc ? undefined : <$ContentNav />
        let footer = appearance?.footer?.surface === "page" ? <$Footer /> : null
        const isPage = meta?.layout === "page"

        return <UXNode name="BaseTheme.Page" props={{}}>
            <LayoutPrimary.Page
                after={footer}
                contentNav={contentNav}
            >
                <$Content>
                    {children}
                </$Content>

                {isPage ? (
                    null
                ) : <$PageFooter>
                    <$BuiltWithXYD />
                </$PageFooter>}
            </LayoutPrimary.Page>
        </UXNode>
    }

    protected Navbar() {
        return <>
            <FwNav />
        </>
    }

    protected Sidebar() {
        return <FwSidebar />
    }

    protected Content({ children }: { children: React.ReactNode }) {
        const meta = useMetadata()
        const appearance = useAppearance()

        const {
            ContentSecondary: $ContentSecondary,
            Breadcrumbs: $Breadcrumbs,
            NavLinks: $NavLinks,
        } = this

        const contentDecorator = appearance?.content?.contentDecorator

        if (contentDecorator === "secondary" && !isDefaultContent(meta)) {
            return <$ContentSecondary>
                {children}
            </$ContentSecondary>
        }

        return <>
            <ContentDecorator metaComponent={meta?.component || undefined}>
                <$Breadcrumbs />

                {/* an API reference page draws its title — and the header
                    controls on that title's line — itself. Here they go
                    right before the content, so a page that opens with its
                    h1 gets them on that h1's line (the decorator's styles) */}
                {isReferencePage(meta) ? null : <FwContextControls appearance="header" />}

                {children}
            </ContentDecorator>

            <$NavLinks />
        </>
    }

    private ContentSecondary({ children }: { children: React.ReactNode }) {
        const meta = useMetadata()
        const settings = useSettings()

        const ContentComponent = useContentComponent()

        const { h1, Subtitle, code } = this.reactContent.components()
        const {
            Breadcrumbs: $Breadcrumbs,
            NavLinks: $NavLinks,
        } = this

        let copyPageElement: React.JSX.Element | null = <FwCopyPage />

        if (
            meta?.copyPage !== true &&
            (
                meta?.copyPage === false ||
                settings.theme?.writer?.copyPage === false
            )
        ) {
            copyPageElement = null
        }

        return <ContentDecorator metaComponent={meta?.component || undefined}>
            <main>
                <xyd-secondary-content>
                    <div part="secondary-content-header">
                        <div>
                            <$Breadcrumbs />

                            <ContentComponent components={{ // TODO: !!! BETTER API !!!
                                ...this.reactContent.noop(),
                                h1,
                                Subtitle,
                                code
                            }} />
                        </div>
                        {copyPageElement}
                        {isReferencePage(meta) ? null : <FwContextControls appearance="header" />}
                    </div>

                    <div part="secondary-content">
                        {children}
                        <$NavLinks />
                    </div>
                </xyd-secondary-content>
            </main>
        </ContentDecorator>
    }

    protected ContentNav() {
        const { TocTop, TocBottom } = this

        return <>
            {/* <TocTop /> */}
            <FwContextControls appearance="toc-top" />

            <div>
                <FwToc />
            </div>

            <TocBottom />
            <FwContextControls appearance="toc-bottom" />
        </>
    }

    protected TocTop() {
        return <div>
            <VideoGuide.Miniature />
        </div>
    }

    protected TocBottom() {
        const meta = useMetadata()
        const tocCard = meta?.tocCard
        const isEmpty = !tocCard || (Array.isArray(tocCard) && tocCard.length === 0) || (!Array.isArray(tocCard) && (!tocCard.link || !tocCard.title || !tocCard.description))
        if (isEmpty) {
            return null
        }

        if (Array.isArray(tocCard)) {
            return <>
                {tocCard.map((card) => (
                    <div>
                        <TocCard key={card.link} href={card.link} title={card.title} description={card.description}
                            icon={card.icon} />
                    </div>
                ))}
            </>
        }

        return <div>
            <TocCard
                title={tocCard.title}
                description={tocCard.description}
                href={tocCard.link}
                icon={tocCard.icon}
            />
        </div>
    }

    protected PageFooter({ children }: { children: React.ReactNode }) {
        const githubButtonContainer = useRef<HTMLDivElement>(null)
        const settings = useSettings()
        const ux = useUXEvents()

        const apps = settings.integrations?.[".apps"]

        let pageFooterBottom: React.ReactNode | null = null

        // TOOD: its's a hack - in the future fork github buttons?
        useUXUnreachableElementTracker(githubButtonContainer, () => {
            ux.docs.github_star.hover({})
        }, () => {
            ux.docs.github_star.click({})
        })

        if (apps?.githubStar) {
            pageFooterBottom = <div part="github-button-container">
                <Text size="small">
                    {apps.githubStar.label}
                </Text>

                <div ref={githubButtonContainer}>
                    <GitHubButton
                        href={apps.githubStar.href}
                        data-icon={apps.githubStar.dataIcon || "octicon-star"}
                        data-size={apps.githubStar.dataSize || "large"}
                        data-show-count={apps.githubStar.dataShowCount || true}
                        aria-label={apps.githubStar.ariaLabel}
                    >
                        {apps.githubStar.title}
                    </GitHubButton>
                </div>
            </div>
        }

        return <>
            <xyd-page-footer>
                {children}

                {/* TODO: in the future */}
                {/* <Surface target="page.footer.bottom"/> */}
                {pageFooterBottom}
            </xyd-page-footer>
        </>
    }

    protected Footer() {
        const settings = useSettings()

        let logoElement: React.ReactNode = null;

        const logo = settings?.components?.footer?.logo

        if (!settings.components?.footer) {
            return null
        }

        if (logo) {
            if (typeof logo === "boolean") {
                logoElement = <FwLogo />
            } else {
                logoElement = FwJsonComponent(logo)
            }
        }

        return <Footer
            kind={settings.components?.footer?.kind}
            logo={logoElement}
            footnote={FwJsonComponent(settings.components?.footer?.footnote || "")}
            socials={settings.components?.footer?.social ? Object.entries(settings.components?.footer?.social).map(([key, value]) => ({
                logo: <IconSocial kind={key as IconSocialProps["kind"]} />,
                href: value
            })) : undefined}
            links={settings.components?.footer?.links}
        />
    }

    protected Breadcrumbs() {
        const appearance = useAppearance()
        const hideSidebar = this.useHideSidebar()

        if (!appearance?.content?.breadcrumbs) {
            return null
        }

        if (hideSidebar) {
            return null
        }

        return <FwBreadcrumbs />
    }

    protected NavLinks() {
        const hideSidebar = this.useHideSidebar()
        const editLink = useEditLink()
        const settings = useSettings()
        const meta = useMetadata()
        const defaultContent = isDefaultContent(meta)

        const editLinkElement = (editLink && !defaultContent) ? <Nav.ItemRaw>
            <Button
                theme="ghost"
                href={editLink}
                icon={
                    settings?.integrations?.editLink?.icon ?
                        <Icon name={settings?.integrations?.editLink?.icon || ""} /> :
                        <svg
                            aria-hidden="true"
                            width={16}
                            height={16}
                            viewBox="0 0 24 24"
                            fill="currentColor"
                        >
                            <path d="M22 7.24a1 1 0 0 0-.29-.71l-4.24-4.24a1 1 0 0 0-1.1-.22 1 1 0 0 0-.32.22l-2.83 2.83L2.29 16.05a1 1 0 0 0-.29.71V21a1 1 0 0 0 1 1h4.24a1 1 0 0 0 .76-.29l10.87-10.93L21.71 8c.1-.1.17-.2.22-.33a1 1 0 0 0 0-.24v-.14l.07-.05ZM6.83 20H4v-2.83l9.93-9.93 2.83 2.83L6.83 20ZM18.17 8.66l-2.83-2.83 1.42-1.41 2.82 2.82-1.41 1.42Z" />
                        </svg>}>
                {settings?.integrations?.editLink?.title || "Edit page"}
            </Button>
        </Nav.ItemRaw> : null

        if (hideSidebar) {
            if (editLinkElement) {
                return <NavLinks>
                    {editLinkElement}
                </NavLinks>
            }

            return null
        }

        return <>
            <FwNavLinks>
                {editLinkElement}
            </FwNavLinks>
        </>
    }

    protected SubNav() {
        return <FwSubNav />
    }
}

function $BuiltWithXYD() {
    const [colorScheme] = useColorScheme()

    const fill = colorScheme === "dark" ? "white" : "black"

    return <a href="https://xyd.dev" target="_blank">
        <xyd-built-with>
            <div part="text">Built with</div>
            <div part="logo">
                <svg xmlns="http://www.w3.org/2000/svg" width={64} height={18} viewBox="0 0 64 18" fill="none">
                    <g clipPath="url(#clip0_3_18)">
                        <path fillRule="evenodd" clipRule="evenodd"
                            d="M12.9447 14.7921H10.6636L14.2428 9.73069L10.8861 4.9901H13.1857L14.9846 7.69901C15.0712 7.84158 15.1577 7.99307 15.2443 8.15347C15.2649 8.1918 15.2854 8.23023 15.3057 8.26877C15.3598 8.37166 15.4048 8.46149 15.4407 8.53824C15.4432 8.54364 15.4458 8.54904 15.4483 8.55446C15.4611 8.51802 15.4751 8.482 15.4904 8.44646C15.5265 8.36139 15.5743 8.26372 15.6337 8.15347C15.7203 7.99307 15.8068 7.84158 15.8934 7.69901L17.6923 4.9901H19.9919L16.6352 9.74852L20.1959 14.7921H17.8963L15.9119 11.8515C15.8254 11.7089 15.7388 11.5485 15.6523 11.3703C15.6317 11.328 15.6113 11.2857 15.5909 11.2434C15.551 11.1606 15.516 11.0873 15.4861 11.0237C15.4734 10.9967 15.4608 10.9696 15.4483 10.9426C15.3988 11.0495 15.3277 11.1921 15.235 11.3703C15.1851 11.4666 15.1319 11.5613 15.0755 11.6542C15.0349 11.7212 14.9922 11.7869 14.9476 11.8515L12.9447 14.7921ZM26.2973 18H24.1831L25.6482 14.2218L21.8464 4.9901H24.0533L26.186 10.5149C26.2523 10.6968 26.3186 10.9065 26.3848 11.1441C26.4058 11.2194 26.426 11.2947 26.4457 11.3703C26.5322 11.703 26.6064 11.9762 26.6682 12.1901C26.7125 11.9988 26.7716 11.76 26.8455 11.4737C26.8544 11.4392 26.8633 11.4047 26.8722 11.3703C26.9588 11.0376 27.0453 10.7525 27.1318 10.5149L29.1347 4.9901H31.2675L26.2973 18ZM33.5671 11.2812V8.51881C33.5671 8.5099 33.5671 8.50099 33.5671 8.49208C33.5713 7.51129 33.8055 6.70741 34.2698 6.08044C34.3394 5.98635 34.4144 5.89603 34.4943 5.8099C35.1125 5.14455 35.9347 4.81188 36.9609 4.81188C37.2432 4.80978 37.5248 4.83873 37.8002 4.89814C38.2353 4.98873 38.637 5.18972 38.9638 5.4802C39.4583 5.92574 39.7056 6.53465 39.7056 7.30693L39.279 6.86139H39.7427L39.687 4.5802V1.78218H41.6899V14.7921H39.7056V12.9208H39.279L39.7056 12.4752C39.7079 12.7346 39.6757 12.9931 39.6097 13.2446C39.5048 13.6495 39.2805 14.0166 38.9638 14.302C38.637 14.5925 38.2353 14.7935 37.8002 14.884C37.5248 14.9435 37.2432 14.9724 36.9609 14.9703C36.5745 14.9741 36.19 14.9196 35.8213 14.8087C35.3085 14.6502 34.8499 14.3611 34.4943 13.9723C33.8762 13.3069 33.5671 12.4099 33.5671 11.2812ZM2.07708 16.7525H0L6.52796 0H8.60504L2.07708 16.7525ZM64 9.92673L55.8771 13.7228V11.905L61.4222 9.35644C61.5629 9.29538 61.7054 9.23815 61.8495 9.18481C61.9412 9.15093 62.0337 9.11902 62.1269 9.08911C62.3475 9.01842 62.5134 8.97113 62.6247 8.94725C62.6257 8.94701 62.6267 8.94677 62.6276 8.94653C62.5884 8.93886 62.5495 8.93007 62.5108 8.92016C62.4265 8.89877 62.3263 8.86931 62.2102 8.83176C62.1731 8.81976 62.136 8.80752 62.0991 8.79505C61.8704 8.71782 61.6447 8.62574 61.4222 8.51881L55.8771 5.9703V4.11683L64 7.91287V9.92673ZM39.687 11.1743V8.60792C39.6886 8.39594 39.6672 8.18438 39.6231 7.97667C39.5654 7.71481 39.4687 7.48414 39.3328 7.28465C39.2758 7.20072 39.2112 7.12171 39.14 7.04852C38.8659 6.76894 38.503 6.58461 38.1083 6.52438C37.956 6.49891 37.8016 6.48645 37.6471 6.48713C37.4323 6.48547 37.218 6.50802 37.0087 6.55432C36.6672 6.62705 36.3545 6.79238 36.1078 7.03069C35.9021 7.23549 35.7516 7.48556 35.6696 7.75907C35.6117 7.94145 35.5751 8.14248 35.5598 8.36216C35.5541 8.44397 35.5514 8.52593 35.5514 8.60792V11.1743C35.55 11.3795 35.5691 11.5844 35.6086 11.7861C35.6563 12.0212 35.734 12.2299 35.8419 12.4122C35.9147 12.5359 36.0041 12.65 36.1078 12.7515C36.3578 12.9928 36.6752 13.1594 37.0217 13.2309C37.2269 13.2751 37.4367 13.2966 37.6471 13.2951C37.8632 13.2969 38.0786 13.2714 38.2878 13.2193C38.6141 13.1386 38.9098 12.9701 39.14 12.7337C39.4759 12.389 39.6571 11.9209 39.6837 11.3295C39.686 11.2778 39.6871 11.226 39.687 11.1743Z"
                            fill={fill} stroke={fill} strokeWidth="0.944882" strokeLinecap="round" />
                    </g>
                    <defs>
                        <clipPath id="clip0_3_18">
                            <rect width={64} height={18} fill="white" />
                        </clipPath>
                    </defs>
                </svg>
            </div>
        </xyd-built-with>
    </a>
}

function isDefaultContent(meta: Metadata) {
    return meta?.openapi ||
        meta?.graphql ||
        meta?.cli ||
        meta?.mcp ||
        meta.component === "atlas" ||
        meta.uniform ||
        meta.layout === "page"
}

/** The per-product accent color is emitted into a `<style>` tag — restrict it to
 *  a plain CSS color charset (hex, rgb()/hsl(), named) so config can't inject CSS. */
function safeCssColor(color?: string): string | undefined {
    if (typeof color !== "string") return undefined
    const c = color.trim()
    return /^[#a-zA-Z0-9(),.%\s\/-]+$/.test(c) && c.length <= 64 ? c : undefined
}

