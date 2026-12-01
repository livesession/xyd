import * as React from "react";
import type { ContextControls } from "./context-controls";

import type { Theme as SyntaxHighlight } from "@code-hike/lighter";
import type { UserConfig as ViteUserConfig } from "vite";

/**
 * Main settings interface for the application
 */
export interface Settings {
  /** Theme configuration for the application */
  theme?: Theme;

  /** Navigation configuration */
  navigation?: Navigation;

  /** API Docs configuration */
  api?: API;

  /** Atlas configuration: how the API reference pages render */
  atlas?: Atlas;

  /** Integrations configuration */
  integrations?: Integrations;

  /** Plugins configuration */
  plugins?: Plugins;

  /**
   * SEO configuration
   */
  seo?: SEO;

  /**
   * AI configuration
   */
  ai?: AI;

  /**
   * Advanced configuration
   */
  advanced?: Advanced;

  /**
   * @internal
   *
   * WebEditor configuration - building blocks for UI editing
   */
  webeditor?: WebEditor;

  /**
   *
   *  Components configuration
   */
  components?: Components;

  /** Engine configuration - advanced engine-like configuration */
  engine?: Engine;

  /**
   * @internal
   * Redirects configuration
   */
  redirects?: Redirects[];

  /**
   * Access control configuration.
   * Enables page-level access control on documentation sites.
   * Protected page content is never included in HTML source --
   * it is code-split into separate JS chunks loaded only after authentication.
   */
  accessControl?: AccessControl;

  /**
   * Internationalization (i18n) configuration.
   *
   * The required source of truth for i18n is `navigation.languages[]`.
   * This `i18n` block is OPTIONAL and carries only site-wide flags
   * (explicit `defaultLocale` override, browser detection, translation catalogs).
   *
   * If `navigation.languages[]` is absent, this block has no effect.
   */
  i18n?: I18nConfig;
}

/**
 * Optional site-wide i18n config.
 * `navigation.languages[]` is the source of truth for per-locale state.
 */
export interface I18nConfig {
  /**
   * Explicit default locale. Overrides any `default: true` shorthand on
   * `navigation.languages[]` entries when set.
   * Must match a `language` declared in `navigation.languages[]`.
   */
  defaultLocale?: string;

  /**
   * When `true`, redirect `/` based on `navigator.language` / `xyd-locale`
   * cookie. Default `false`.
   */
  detectLanguage?: boolean;

  /**
   * Translation catalogs for `"i18n: <key>"` references in component
   * config. Either a path to a JSON file, or an inline catalog object,
   * keyed by locale code. If omitted, the framework auto-discovers
   * `i18n/{language}.json` files at the project root.
   */
  catalogs?: Record<string, string | TranslationCatalog>;
}

/**
 * Translation catalog. Keys may be flat dot-paths
 * (e.g. `"footer.resources.header"`) OR nested objects; both shapes
 * coexist in one file.
 */
export interface TranslationCatalog {
  [key: string]: string | TranslationCatalog;
}

// ------ START settings for theme START ------
// #region Theme
/**
 * Theme configuration that changes the look and feel of the project
 */
export interface Theme {
  /**
   * A theme name.
   */
  readonly name: ThemePresetName | (string & {});

  /**
   * Path to logo image or object with path to "light" and "dark" mode logo images, and where the logo links to.
   */
  logo?: string | Logo | React.JSX.Element;

  /**
   * Font configuration for the theme.
   */
  fonts?: ThemeFont;

  /**
   * Path to the favicon image. For example: /path/to/favicon.svg
   */
  favicon?: string;

  /**
   * The iconify library setup.
   */
  icons?: Icons;

  /**
   * Appearance configuration for the theme.
   */
  appearance?: Appearance;

  /**
   * Writer configuration for the theme.
   */
  writer?: Writer;

  /**
   * Coder configuration for the theme, including options like syntax highlighting.
   */
  coder?: Coder;

  /**
   * Head configuration
   */
  head?: HeadConfig[];

  /**
   * Custom scripts to be added to the head of the every page.
   * Paths are relative to the root of the project or absolute.
   */
  scripts?: Script[];
}

export type ThemeFont =
  | Font
  | Font[]
  | {
      body?: Font | Font[];
      coder?: Font | Font[];
    };
// #endregion Theme

export interface Font {
  /**
   * The font family to use.
   */
  family?: string;

  /**
   * The font weight to use.
   */
  weight?: string;

  /**
   * The font src to use.
   */
  src?: string;

  /**
   * The font format to use.
   */
  format?: "woff2" | "woff" | "ttf";
}

/**
 * Coder configuration for the theme, including options like syntax highlighting.
 */
export interface Coder {
  /**
   * If `true` then code blocks will have line numbers by default.
   */
  lines?: boolean;

  /**
   * If `true` then code blocks will have a scrollbar by default.
   */
  scroll?: boolean;

  /**
   * Syntax highlighting configuration.
   */
  syntaxHighlight?: SyntaxHighlight;
}

export interface Writer {
  /**
   * The maximum number of table of conten§ts levels.
   */
  maxTocDepth?: number;

  /**
   * Copy page button
   */
  copyPage?: boolean;
}

/**
 * Appearance configuration for the theme.
 */
export interface Appearance {
  /**
   * The default color scheme to use.
   */
  colorScheme?: "light" | "dark" | "os" | false;

  /**
   * If `false` then the color scheme button will not be displayed.
   */
  colorSchemeButton?: false;

  /**
   * Colors configuration for the theme.
   */
  colors?: Colors;

  /**
   * CSS tokens for the theme.
   */
  cssTokens?: { [token: string]: string };

  // TODO: global and theme presets?
  /**
   * Presets for the theme.
   */
  presets?: string[];

  /**
   * Logo appearance for the theme.
   */
  logo?: AppearanceLogo;

  /**
   * Search appearance for the theme.
   */
  search?: AppearanceSearch;

  /**
   * Header appearance for the theme.
   */
  header?: AppearanceHeader;

  /**
   * Tabs appearance for the theme.
   */
  tabs?: AppearanceTabs;

  /**
   * Sidebar appearance for the theme.
   */
  sidebar?: AppearanceSidebar;

  /**
   * Buttons appearance for the theme.
   */
  buttons?: AppearanceButtons;

  /**
   * Table appearance for the theme.
   */
  tables?: AppearanceTables;

  /**
   * Banner appearance for the theme.
   */
  banner?: AppearanceBanner;

  /**
   * Content appearance for the theme.
   */
  content?: AppearanceContent;

  /**
   * Footer appearance for the theme.
   */
  footer?: AppearanceFooter;

  /**
   * Navigation dropdown appearance (header anchors & tabs `dropdownMenu`).
   */
  navigationDropdown?: AppearanceNavigationDropdown;
}

export interface Colors {
  /**
   * The primary color of the theme.
   */
  primary: string;

  /**
   * The light color of the theme.
   */
  light?: string;

  /**
   * The dark color of the theme.
   */
  dark?: string;
}

export interface AppearanceTabs {
  /**
   * The tabs to display in the header.
   */
  surface?: "center" | "sidebar";
}

/**
 * AppearanceLogo configuration for the theme.
 */
export interface AppearanceLogo {
  /**
   * If `true` then the logo will be displayed on the sidebar.
   */
  sidebar?: boolean | "mobile" | "desktop";

  /**
   * If `true` then the logo will be displayed on the header.
   */
  header?: boolean | "mobile" | "desktop";
}

/**
 * Fine-grained breadcrumbs options (the object form of
 * {@link AppearanceContent.breadcrumbs}).
 */
export interface AppearanceBreadcrumbs {
  /**
   * If `true` (default) breadcrumb items that resolve to a real route render as
   * clickable links; if `false` every crumb is plain text.
   */
  links?: boolean;

  /**
   * If `true` (default) the top-level segment (the tab/route the page belongs to,
   * e.g. "Guides") is included; if `false` it is omitted.
   */
  rootLevel?: boolean;
}

export interface AppearanceContent {
  /**
   * Content decorator for the theme.
   */
  contentDecorator?: "secondary";

  /**
   * Controls the breadcrumbs. `true`/`false` toggles them; an object
   * ({@link AppearanceBreadcrumbs}) additionally configures `links` and
   * `rootLevel` (both default `true`).
   */
  breadcrumbs?: boolean | AppearanceBreadcrumbs;

  /**
   * If `true` then the section separator will be displayed.
   */
  sectionSeparator?: boolean;
}

export interface AppearanceFooter {
  /**
   * The footer surface.
   */
  surface?: "page";
}

export interface AppearanceSearch {
  /**
   * If `true` then the search bar will be displayed as a full width.
   */
  fullWidth?: boolean;

  /**
   * If `true` then the search bar will be displayed on the sidebar.
   */
  sidebar?: boolean | "mobile" | "desktop";

  /**
   * If `true` then the search bar will be displayed in the middle of the header.
   */
  middle?: boolean | "mobile" | "desktop";

  /**
   * If `true` then the search bar will be displayed on the right side of the header.
   */
  right?: boolean | "mobile" | "desktop";
}

export interface AppearanceHeader {
  /**
   * If `true` then the header external links will display an external arrow.
   */
  externalArrow?: boolean;

  /**
   * If `right` then separator will be displayed on the right side of the header.
   */
  separator?: "right";

  /**
   * The type of the header.
   */
  type?: "classic" | "pad";

  /**
   * The button size of the header.
   */
  buttonSize?: "sm" | "md" | "lg";
}

export interface AppearanceSidebar {
  /**
   * If `true` then the sidebar will display a scroll shadow.
   */
  externalArrow?: boolean;

  /**
   * If `true` then the sidebar will display a scroll shadow.
   */
  scrollShadow?: boolean;

  /**
   * The color of the sidebar scrollbar.
   */
  scrollbar?: "secondary";

  /**
   * The color of the sidebar scrollbar.
   */
  scrollbarColor?: string;

  /**
   * The transition behaviour of the sidebar scroll when navigating to a new page.
   */
  scrollTransition?: "smooth" | "instant";

  /**
   * Letter-casing of sidebar group headers. Defaults to `"uppercase"`; set
   * `"none"` to render group labels exactly as authored.
   */
  groupCase?: "none" | "uppercase";

  /**
   * Which element scrolls. `"list"` (default): only the item list scrolls, below
   * the fixed (pinned) region. `"sidebar"`: the WHOLE sidebar scrolls — the
   * scrollbar spans its full height — and the fixed region sticks to the top
   * while items scroll beneath it.
   */
  scroll?: "list" | "sidebar";
}

export interface AppearanceButtons {
  rounded?: boolean | "lg" | "md" | "sm";
}

export interface AppearanceNavigationDropdown {
  /**
   * Trigger chevron behavior when the menu is open. `"rotate"` (default) flips the
   * chevron; `"static"` leaves it unchanged.
   */
  chevron?: "rotate" | "static";

  /**
   * Menu item layout. `"flush"` makes the hovered item background touch all four
   * edges of the popover (no surrounding padding); `"padded"` (default) keeps a
   * small inset with rounded item corners.
   */
  items?: "padded" | "flush";
}

export interface AppearanceTables {
  /**
   * The kind of the table.
   */
  kind?: "secondary";
}

export interface AppearanceBanner {
  /**
   * If `true` then the banner will have fixed position (always visible).
   */
  fixed?: boolean;
}

/**
 * Configuration type for head elements that can be added to the HTML head.
 * Format: [tagName, attributes, content]
 *
 * @example: ['script', { src: 'https://example.com/script.js', defer: true }]
 */
export type HeadConfig = [string, Record<string, string | boolean>, string?];

export type Script = string;

/**
 * Logo configuration interface
 */
export interface Logo {
  /** Path to the logo in light mode. For example: `/path/to/logo.svg` */
  light?: string;

  /** Path to the logo in dark mode. For example: `/path/to/logo.svg` */
  dark?: string;

  /**
   * Alternative text for the logo image. The logo is the only content of the
   * link to the home page, so this doubles as that link's accessible name.
   * Defaults to `seo.metatags["og:site_name"]`, then to `"Home"`.
   */
  alt?: string;

  /** External href to when clicking on the logo */
  href?: string;

  /** The page to link to when clicking on the logo */
  page?: string;
}

export interface IconLibrary {
  /** The iconify library name */
  name: string;

  /** The iconify library version */
  version?: string;

  /** The default iconify icon name */
  default?: boolean;

  /** Merge icons from the library into the default iconify library */
  noprefix?: boolean;
}

export interface Icons {
  /** The iconify library */
  library?: string | IconLibrary | (string | IconLibrary)[];
}

/** Available theme preset names */
export type ThemePresetName =
  | "poetry"
  | "cosmo"
  | "opener"
  | "picasso"
  | "gusto"
  | "solar"
  | "terrarium";

/** Search bar location options */
export type SearchType = "side" | "top";

// ------ END  settings for theme END ------

// ------ START  settings for navigation START ------
/**
 * Navigation configuration interface
 */
export interface Navigation {
  /**
   * Sidebar navigation - main navigation on the left side of the page.
   *
   * Optional when `languages` is set (each language entry carries its own sidebar).
   */
  sidebar?: SidebarNavigation;

  /**
   * Tabs navigation - navigation through tabs.
   */
  tabs?: Tabs;

  /**
   * Sidebar dropdown navigation - navigation through dropdown in the sidebar.
   */
  sidebarDropdown?: SidebarDropdown;

  /**
   * Segments navigation - navigation elements visible only on specific routes.
   */
  segments?: Segment[];

  /**
   * Anchors navigation - fixed navigation, for anchor-like elements.
   */
  anchors?: Anchors;

  /**
   * Per-locale navigation entries (i18n).
   *
   * When present, the framework switches into i18n mode:
   * - The default locale's content lives at the content root (URLs unprefixed).
   * - Each non-default locale's content lives under `<language>/` and is
   *   served at `/<language>/<slug>`.
   *
   * Mutually exclusive with the flat `sidebar`/`tabs`/`anchors` shape on the
   * parent `Navigation`.
   */
  languages?: LanguageNavigation[];
}

/**
 * Per-locale navigation block. Same shape as `Navigation` plus locale fields.
 */
export interface LanguageNavigation {
  /**
   * ISO 639-1 code for this locale. Used in URLs (`/{language}/...`).
   */
  language: string;

  /**
   * Native display name shown in the locale switcher (`Polski`, not `Polish`).
   */
  name?: string;

  /**
   * Marks this entry as the default locale (URLs unprefixed).
   * Ignored when `i18n.defaultLocale` is set explicitly.
   * If neither is set, the first entry wins.
   */
  default?: boolean;

  /**
   * Text direction. Sets `<html dir>` on pages of this locale.
   * Defaults to `"ltr"`.
   */
  dir?: "ltr" | "rtl";

  /**
   * Per-locale overrides for top-level `Settings` keys (e.g. `components.footer`,
   * `theme.head`, `seo`). Shallow-merged on top of root settings when serving
   * this locale. If you override `components.footer`, the whole footer config
   * is replaced for this locale.
   */
  overrides?: Partial<Settings>;

  /** Sidebar navigation for this locale. */
  sidebar?: SidebarNavigation;

  /** Tabs navigation for this locale. */
  tabs?: Tabs;

  /** Sidebar dropdown for this locale. */
  sidebarDropdown?: SidebarDropdown;

  /** Segments for this locale. */
  segments?: Segment[];

  /** Anchors for this locale. */
  anchors?: Anchors;
}

export type SidebarDropdown = NavigationItem[];

/**
 * Tabs configuration
 */
export type Tabs = NavigationItem[];

/**
 * Sidebar navigation type
 */
export type SidebarNavigation = (SidebarRoute | Sidebar | string)[];

/**
 * Sidebar route configuration
 */
export interface SidebarRoute {
  /** Route for this sidebar */
  route: string;

  /** The group of the route */
  group?: string | false;

  /** The id of the route */
  id?: string;

  /** Sidebar pages within this route or sub routes */
  pages: Sidebar[] | SidebarRoute[];
}

// TODO: rename to NavigationGroup ?

/**
 * Sidebar configuration
 */
export interface Sidebar {
  /** The name of the group */
  group?: string | false;

  /**
   * Makes the group itself a real page (the "Group Page" feature). When set, the
   * group resolves to this route — so it becomes a clickable breadcrumb
   * automatically. (Clickable group headers in the sidebar are still Coming Soon.)
   */
  page?: string;

  /**
   * Label for a `{ page, title }` entry — a page reference with no `group` and no
   * `pages`. It overrides the page's frontmatter title, and is the only way to
   * label a route that has no markdown behind it, such as a generated API
   * reference: without it the sidebar row renders blank.
   */
  title?: string;

  /**
   * The relative paths to the markdown files that will serve as pages.
   * Note: groups are recursive, so to add a sub-folder add another group object in the page array.
   */
  pages?: PageURL[];

  /**
   * The icon of the group.
   */
  icon?: string;

  /**
   * Open this group on load, even when the reader is on a page outside it.
   * Sets the INITIAL state only — it is a default, not a lock: the group still
   * opens by itself when it holds the active page, and a reader who collapses
   * it keeps it collapsed for as long as they stay on the page (like the rest
   * of the sidebar's open state, it starts over on the next one).
   * Only meaningful for a nested group — top-level groups are always open.
   */
  expanded?: boolean;

  /**
   * Fold this group behind a toggle on its header: it starts collapsed and
   * opens on a click, or when it holds the active page (like the rest of the
   * sidebar's open state, it starts over on the next page). Only meaningful
   * for a TOP-LEVEL group — a nested group starts collapsed anyway (see
   * `expanded`). The generated API reference sets it on its objects group
   * (`api.openapi[..].options.objectsCollapsed`).
   */
  collapsed?: boolean;

  /**
   * The order of the group.
   */
  order?: Order;

  /**
   * Treat this group's pages as a table of contents instead of real pages.
   * Their markdown files are NOT routable (no routes, no prerender) — the
   * content of every page is injected as a section into the enclosing route's
   * index page, sidebar items scroll to those sections (with scroll-spy active
   * marking), and the right-hand TOC is hidden on that composed page.
   *
   * `true` enables it with defaults; the object form tunes behaviors
   * (all default to enabled).
   */
  asToc?: boolean | SidebarAsTocOptions;
}

/**
 * Behavior options for an `asToc` sidebar group (the object form).
 * Every option defaults to `true` — `asToc: true` ≡ `asToc: {}`.
 */
export interface SidebarAsTocOptions {
  /**
   * TOC-style visual indicator on the group's sidebar items (the vertical
   * track line the right-hand TOC uses). Default `true`.
   */
  indicator?: boolean;

  /**
   * Breadcrumbs on the composed host page that follow the section being
   * read (group name / section title, updated by scroll). Default `true`.
   */
  breadcrumbs?: boolean;
}

type Order = 0 | -1 | { after: string } | { before: string };

/**
 * A custom React component rendered AS a sidebar item.
 *
 * `component` is a path (relative to the docs project, e.g.
 * `"./components/TryNewVersion"`) to a module whose DEFAULT export is a function
 * component. It renders inside the framework context, so it may use
 * `@xyd-js/framework/react` hooks; `props` are passed to it. `fixed: true` pins it
 * in the sidebar's fixed region (above the scrollable list).
 */
export interface ComponentPage {
  /** Pin this item in the sidebar's fixed region (stays visible on scroll). */
  fixed?: boolean;
  /**
   * A path to a default-export React component (relative to the docs project),
   * or an object with that path under `import` plus `props` for the component.
   */
  component: string | ComponentPageImport;
}

/** Object form of `ComponentPage.component`: an import path plus optional props. */
export interface ComponentPageImport {
  /** Path to a default-export React component, relative to the docs project. */
  import: string;
  /** Props passed to the component. */
  props?: Record<string, any>;
}

/**
 * Page URL type
 */
export type PageURL = string | VirtualPage | SourcePage | Sidebar | ComponentPage;

/**
 * A page whose URL differs from its markdown file path.
 *
 * Sugar for the {@link VirtualPage} object form — normalized at boot
 * (`{ page, source }` → `{ virtual: source, page }`), so the whole engine
 * only ever sees the virtual shape. Use it when several files should share a
 * URL scheme, e.g. per-framework variants:
 *
 * ```json
 * { "page": "docs/angular/logs", "source": "docs/logs.angular" }
 * { "page": "docs/bun/logs",     "source": "docs/logs.bun" }
 * ```
 */
export interface SourcePage {
  /** The URL the page serves at. */
  page: string;

  /** The markdown file path, extension-less — like a string page entry
   * (`docs/logs.angular` → `docs/logs.angular.md`/`.mdx`). */
  source: string;

  /** Optional sidebar label override. */
  title?: string;

  /** Page context controls for THIS page (replaces the global set). */
  contextControls?: ContextControls;
}

/**
 * @internal
 *
 * Virtual page type
 *
 * Virtual pages are composition of pages, needed for templating e.g in uniform
 *
 * Example:
 *
 * {
 *  pages: [0
 *    ".xyd/.cache/.content/docs/rest/todo:docs/rest/todo",
 *  ]
 * }
 *
 * above will be rendered as docs/rest/todo.md using composition from xyd's `.content`
 */
export type VirtualPage =
  | string
  | {
      /** The virtual page to use for the page */
      virtual: string;

      /** The page to use for the page */
      page: string;

      /** The template to use for the page */
      templates?: string | string[];

      /** Page context controls for THIS page (replaces the global set). */
      contextControls?: ContextControls;
    };

/**
 * How a matched {@link Segment} is presented.
 *
 * - `"sidebarDropdown"` — a click dropdown at the top of the sidebar.
 * - `"logoTrailing"` — a hover product-switcher rendered right after the logo
 *   (wherever the active theme places its logo — header or sidebar). The trigger
 *   shows the active page's title (falling back to the segment `title`), and the
 *   menu is the segment `pages` with a check on the active one.
 * - `"tabs"` — a horizontal tab bar in the sub-navigation, scoped to the
 *   segment's `route`. Each `page` is a section: its `page` (a route prefix)
 *   decides which tab is active, and its `href` is the landing page the tab
 *   links to. Use one route-scoped `tabs` segment per product to get
 *   per-product tab bars (e.g. Documentation / API / CLI).
 */
export type SegmentAppearance = "sidebarDropdown" | "logoTrailing" | "tabs";

/**
 * Object form of {@link Segment.appearance}: a `kind` (same values as the string
 * form) plus kind-specific `options`. The options shape depends on the kind —
 * currently only `sidebarDropdown` has options.
 */
export type SegmentAppearanceConfig =
  | SegmentAppearanceSidebarDropdown
  | { kind: "logoTrailing" }
  | { kind: "tabs" };

/** `appearance: { kind: "sidebarDropdown", options }` */
export interface SegmentAppearanceSidebarDropdown {
  kind: "sidebarDropdown";
  options?: {
    /**
     * Render the section switcher in the sidebar's FIXED (pinned) region — it
     * stays visible while the item list scrolls. Defaults to `false` (rendered
     * at the top of the scrollable list).
     */
    fixed?: boolean;
  };
}

/**
 * Segment configuration
 */
export interface Segment {
  /**
   * Route this segment is scoped to. When a **string**, the segment only shows
   * under that route prefix (route-scoped). When **omitted or `false`**, the
   * segment is GLOBAL — always visible (e.g. a top-level product switcher). The
   * globalness comes from the absence of a route, NOT from the `appearance`.
   */
  route?: string | false;

  /** Title of this segment */
  title?: string;

  /**
   * Appearance of this segment — a {@link SegmentAppearance} string, or the
   * object form {@link SegmentAppearanceConfig} carrying kind-specific options
   * (e.g. `{ kind: "sidebarDropdown", options: { fixed: true } }`).
   */
  appearance?: SegmentAppearance | SegmentAppearanceConfig;

  /** How a `logoTrailing` segment's dropdown opens. Defaults to `"hover"`. */
  trigger?: "hover" | "click";

  /**
   * `logoTrailing` only: render the trigger ICON-ONLY — show the active item's
   * icon at a larger size and hide the trigger title label. Use when the icon is
   * a full wordmark image (logo + product name) so a text label is redundant.
   * Defaults to `false`.
   */
  iconOnly?: boolean;

  /**
   * `logoTrailing` only: a custom component rendered AS this segment's dropdown
   * PANEL (e.g. a rich multi-column product mega-menu), instead of the default
   * `pages` list. A path to a default-export React component (relative to the docs
   * project), or `{ import, props }`. Resolved through the same user-components
   * registry as sidebar `ComponentPage` components, so it may use
   * `@xyd-js/framework/react` hooks; the framework also passes it the active item,
   * the segment, and the resolved `items`.
   */
  component?: string | ComponentPageImport;

  /** Items within this segment */
  pages: NavigationItem[];
}

/**
 * Core interface for navigation items
 */
export interface NavigationItem {
  /**
   * The navigation item title
   */
  title?: string;

  /**
   * The navigation item description
   */
  description?: string;

  /**
   * The navigation page, if set it redirects to the page + matches based on routing
   */
  page?: string;

  /**
   * The navigation href, if set it redirects but does not match based on routing
   */
  href?: string;

  /**
   * The navigation item icon
   */
  icon?: string | React.ReactNode;

  /**
   * Accent color (any CSS color) for this item. Used by `logoTrailing` product
   * switchers and accent-aware themes (e.g. `terrarium`) to recolor the UI per
   * product — the active item's `color` is applied as `--theme-color-primary`.
   */
  color?: string;

  /**
   * Nested navigation rendered as a dropdown menu under this item.
   *
   * Recursive — a child may itself declare `dropdownMenu` to create submenus
   * (e.g. `api → [Browser SDK, REST API, GraphQL]`). Supported on header anchors
   * and tabs. Accepts a plain item array, or the object form {@link DropdownMenu}
   * carrying menu-level options (e.g. `{ itemsPerColumn: 7, items: [...] }`).
   */
  dropdownMenu?: NavigationItem[] | DropdownMenu;

  /**
   * Render this item on the RIGHT of the header rather than with its siblings,
   * before the search box — for a tab that is a reference you look things up in
   * rather than a stop in the reading order (e.g. an API reference).
   *
   * Honored only by the `tabs` appearance, and there only for `"right"` — the
   * union matches {@link WebEditorHeader}, which intersects this type and already
   * carries both values. The item keeps everything a centered tab has, including
   * `dropdownMenu` and route-prefix active highlighting.
   */
  float?: "right" | "center";

  /**
   * Nested navigation items — recursive. Honored ONLY by sidebar-dropdown
   * surfaces (`navigation.sidebarDropdown` and `appearance: "sidebarDropdown"`
   * segments): an entry with `pages` (typically without `page`/`href`) renders
   * as an inline-expandable GROUP row inside the dropdown popover — clicking
   * it expands its children (indented) within the same popover. `title`,
   * `icon`, and `description` apply to the group row. Other appearances
   * (tabs, logoTrailing) ignore nesting.
   */
  pages?: NavigationItem[];

  /**
   * How the `dropdownMenu` opens. Defaults to `"hover"`.
   */
  trigger?: "hover" | "click";
}

/**
 * Object form of {@link NavigationItem.dropdownMenu}: the menu items plus
 * menu-level options.
 */
export interface DropdownMenu {
  /** The menu items. */
  items: NavigationItem[];

  /**
   * Maximum items rendered in ONE COLUMN — overflowing items wrap into
   * additional columns (e.g. `7` renders a 12-item menu as two columns of
   * 7 + 5). Omit for a single column.
   */
  itemsPerColumn?: number;
}

export type NavigationItemButton = NavigationItem & {
  button: "primary" | "secondary";
};

export type NavigationItemSocial = NavigationItem & {
  social: Social;
};

/**
 * Anchor root configuration
 */
export interface Anchors {
  /** Header anchors */
  header?: AnchorHeader[];

  /** Sidebar anchors */
  sidebar?: {
    top?: NavigationItem[];

    bottom?: NavigationItem[];
  };
}

// TODO: in the future
type AnchorHeaderGithub = {
  githubUrl: string;
};

export type AnchorHeader =
  | NavigationItem
  | NavigationItemButton
  | NavigationItemSocial;

// ------ END settings for navigation END ------

// ------ START settings for webeditor START ------
/**
 * WebEditor navigation item configuration
 */
export type WebEditorNavigationItem = NavigationItem &
  Partial<JSONComponent> & {
    /**
     * If `true` then the item will be displayed on mobile.
     */
    mobile?: boolean;

    /**
     * If `true` then the item will be displayed on desktop.
     */
    desktop?: boolean;
  };

export interface Components {
  /**
   * WebEditor banner configuration
   */
  banner?: WebEditorBanner;

  /**
   * Global page context controls — contextual page actions (copy page,
   * view markdown, ChatGPT/Claude, MCP), a content-version switcher,
   * dropdown grouping, or custom components — rendered on every page at
   * their `appearance` slot (`header` | `toc-top` | `toc-bottom`). A page
   * can override or opt out via frontmatter `contextControls:` or its
   * sidebar entry (`{ page, contextControls }`).
   */
  contextControls?: ContextControls;

  /**
   * WebEditor footer configuration
   */
  footer?: WebEditorFooter;

  /**
   * Built-in "filter sidebar" input that narrows the sidebar tree to matching
   * items. It renders in the sidebar's fixed (pinned) region. `true` uses the
   * default placeholder; pass a {@link FilterSidebar} object to customize the
   * placeholder and scope it to specific routes.
   */
  filterSidebar?: boolean | FilterSidebar;
}

/**
 * Configuration for the built-in sidebar filter input (`components.filterSidebar`).
 */
export interface FilterSidebar {
  /** Placeholder text for the filter input. Defaults to `"Filter sidebar"`. */
  placeholder?: string;

  /**
   * Render the filter ONLY on pages whose route is under one of these prefixes
   * (e.g. `["terraform/language"]`). A page matches when its slug starts with a
   * listed prefix. Omit (or leave empty) to show the filter on every page.
   */
  routes?: string[];
}

// TODO: webeditor appearance?
/**
 * WebEditor configuration
 */
export interface WebEditor {
  /**
   * WebEditor header configuration
   */
  sidebarTop?: WebEditorNavigationItem[];

  /**
   * WebEditor header configuration
   */
  header?: WebEditorHeader[];

  /**
   * WebEditor header configuration
   */
  subheader?: WebEditorSubHeader;
}

export type Social =
  | "x"
  | "facebook"
  | "youtube"
  | "discord"
  | "slack"
  | "github"
  | "linkedin"
  | "instagram"
  | "hackernews"
  | "medium"
  | "telegram"
  | "bluesky"
  | "reddit";

export interface WebEditorFooter {
  kind?: "minimal";

  logo?: boolean | ComponentLike;

  /** Footer socials */
  social?: {
    [K in Social]?: string;
  };
  /** Footer links  */
  links?: WebEditorFooterLinks;

  /** Footer footnote */
  footnote?: ComponentLike;
}

export type WebEditorFooterLinks =
  | WebEditorFooterLink[]
  | WebEditorFooterLinkItem[];

export interface WebEditorFooterLink {
  header: string;
  items: WebEditorFooterLinkItem[];
}

export type WebEditorFooterLinkItem = {
  label: string;
  href: string;
};

export interface WebEditorBanner {
  /**
   * Banner content.
   */
  content: ComponentLike;

  /**
   * Banner label.
   */
  label?: string;

  /**
   * Banner kind.
   */
  kind?: "secondary";

  /**
   * Banner href.
   */
  href?: string;

  /**
   * Banner icon.
   */
  icon?: string;

  // /**
  //  * Banner store. TODO: in the future
  //  */
  // store?: number
}

/**
 * WebEditor header configuration
 */
export type WebEditorHeader = WebEditorNavigationItem & {
  /** Float the header to the right */
  float?: "right" | "center";
};

/**
 * WebEditorSubHeader header configuration
 */
export interface WebEditorSubHeader {
  /** Items of this subheader */
  items: WebEditorNavigationItem[];

  /** Title of this segment */
  title?: string;
}

// ------ END settings for webeditor END ------

// ------ START settings for API START ------
/**
 * Atlas configuration: how the API reference pages (the pages the `api`
 * sources generate) render.
 *
 * ```json
 * { "atlas": { "sidebar": { "methods": "icon" } } }
 * ```
 */
export interface Atlas {
  /** The sidebar rows of the API reference pages. */
  sidebar?: AtlasSidebar;

  /** The responses in an operation's examples. */
  responses?: AtlasResponses;

  /**
   * Every content-type switch of an operation: a request body's and a
   * response's, in its definitions and in its examples. `false` hides them
   * (the first content type shows); `{ "min": 2 }` shows a switch only when
   * there are at least that many content types to pick from, so a lone
   * `application/json` is not shown. Shown always by default.
   */
  contentTypes?: false | AtlasContentTypes;
}

export interface AtlasResponses {
  /**
   * How a response's status codes are picked in an operation's examples.
   * `"tabs"` (default): a row of tabs above the response's code.
   * `"dropdown"`: a dropdown in the code's header, before its content types.
   */
  statuses?: "tabs" | "dropdown";
}

export interface AtlasContentTypes {
  /** The fewest content types a switch shows with. Default 1. */
  min?: number;
}

export interface AtlasSidebar {
  /**
   * How an API reference page's HTTP method shows in its sidebar row.
   * `"badge"` (default): the method's name after the title (`GET`, `POST`,
   * `DEL`). `"icon"`: an arrow in a tinted square before the title: ↙ for a
   * read (`GET`, `HEAD`, `OPTIONS`), ↗ for a write (`POST`, `PUT`, `PATCH`),
   * × for `DELETE`, `</>` for any other method. The current page's square is
   * filled.
   */
  methods?: "badge" | "icon";
}

/**
 * API Docs configuration interface
 */
export interface API {
  /**
   * OpenAPI configuration
   */
  openapi?: APIFile;

  /**
   * GraphQL configuration
   */
  graphql?: APIFile;

  /**
   * Sources configuration
   */
  sources?: APIFile;

  /**
   * MCP server configuration. Source is a remote MCP server URL (http/https/sse).
   * Tools and resources from the server are rendered as API reference pages.
   */
  mcp?: MCPAPIFile;

  /**
   * CLI configuration. Each source is an OpenCLI spec (a JSON file path or URL).
   *
   * Point it at a spec to auto-generate one reference page per command
   * (arguments + options), the same way `openapi` / `graphql` generate pages:
   *
   * ```json
   * { "api": { "cli": [{ "source": "./spice.opencli.json", "route": "docs/cli" }] } }
   * ```
   */
  cli?: APIFile;
}

/**
 * MCP API file configuration. URL shorthand, advanced, or named map.
 */
export type MCPAPIFile =
  | string
  | MCPAPIFileAdvanced
  | MCPAPIFileAdvanced[]
  | { [name: string]: string | MCPAPIFileAdvanced };

export interface MCPAPIFileAdvanced {
  /** MCP server URL (http/https/sse). */
  source: string;

  /** Sidebar route prefix to nest the generated pages under. */
  route?: string;

  /** Per-source options. */
  info?: MCPAPIInfo;
}

export interface MCPAPIInfo {
  /** Display name for the server in the docs. */
  name?: string;

  /**
   * Bearer token sent as `Authorization: Bearer <token>`.
   * Supports `$ENV_VAR` substitution via the standard settings env replacement.
   */
  token?: string;

  /** Additional request headers (e.g. cookies, custom API keys). */
  headers?: Record<string, string>;
}

/**
 * API file configuration. Can be a path, an array of paths, a map of paths, or an advanced configuration
 */
export type APIFile = string | string[] | APIFileMap | APIFileAdvanced;

/**
 * API file map type
 */
export type APIFileMap = {
  [name: string]: string | APIFileAdvanced;
};

/**
 * API file advanced type
 */
export type APIFileAdvanced = {
  /** Source configuration */
  source: string;

  /** Route configuration */
  route?: string;

  /** API information configuration */
  info?: APIInfo;

  /** Preset-specific rendering options (e.g. CLI). */
  options?: APIFileOptions;

  /**
   * SDK-native reference docs (OpenAPI sources only). Generates per-language
   * SDK types, method signatures, and usage samples at BUILD time via the
   * OpenSDK toolchain, with the raw-HTTP (cURL) view kept as a first-class
   * entry in the page-wide language switcher. `true` enables all languages;
   * the object form restricts them. Ignored for graphql/cli/mcp sources.
   */
  sdk?: boolean | APISdkConfig;
};

/** One of the SDK languages the OpenSDK toolchain can emit docs for. */
export type APISdkLanguage =
  | "go"
  | "python"
  | "typescript"
  | "ruby"
  | "java"
  | "csharp";

/** Object form of {@link APIFileAdvanced.sdk}. */
export interface APISdkConfig {
  /**
   * The SDK languages shown in the switcher, in this order — the raw-HTTP
   * `Shell` entry always comes first. Unknown ids are ignored. Empty/omitted →
   * all six, in the default order (go, python, typescript, ruby, java, csharp).
   * For a spec that carries `x-sdk`, the list narrows the spec's own
   * `x-sdk.languages` and sets their order; without a list the spec's order is
   * kept. The reader's choice is one per site (`?lang=<id>` in the URL seeds
   * it) and the markdown code groups of different languages follow it.
   */
  languages?: APISdkLanguage[];
}

/**
 * Preset-specific rendering options for an API source.
 */
export interface APIFileOptions {
  /**
   * (CLI) Render the CLI's global options on every command page. When `false`
   * (the default), the global options are rendered once as a dedicated
   * "Global options" page in the sidebar instead of repeated on each command.
   */
  globalOptionsPerCommand?: boolean;

  /**
   * (OpenAPI) The name of the group that lists the component-schema ("object")
   * pages: the top-level objects group and, under the `per-area` layout, the
   * sub-group an object page with an `x-docs.group` is nested under inside
   * that resource group, after its endpoints. Default `"Objects"`.
   */
  objectsGroup?: string;

  /**
   * (OpenAPI) Where the object pages sit in the generated navigation (no
   * `x-docs.sidebar`). `"grouped"` (the default): one top-level objects group,
   * the last group of the navigation — the pages without a resource group
   * first, then one collapsed sub-group per resource group (`x-docs.group`)
   * in the order the groups appear above it. `"per-area"`: an object page with
   * a resource group is nested under that group's own objects sub-group, after
   * its endpoints; the pages without one keep the top-level objects group.
   */
  objectsLayout?: "grouped" | "per-area";

  /**
   * (OpenAPI) How a page without an `x-docs.path` gets its path under the
   * route. `"operation-id"` (the default): the `operationId` of an operation
   * (else a slug of its summary), `objects/<Name>` for a component schema.
   * `"title"`: an operation derives `<group>/[<sub-resource>/]<verb>` from its
   * group and a verb-first summary ("Create widget" in `widgets` →
   * `widgets/create`, "List widget parts" → `widgets/parts/list`), keeping the
   * default when the summary is not verb-first or the operation has no group;
   * a component schema derives `<group>/<label>` (`objects/<label>` without a
   * group), the label its constant `object` value verbatim, else its name in
   * kebab-case. An `x-docs.path` on the operation or the schema wins in both
   * modes; the sidebar labels and groups are unchanged either way.
   */
  operationPaths?: "operation-id" | "title";

  /**
   * (OpenAPI) Whether the generated navigation's top-level objects group (the
   * `grouped` layout's last group) starts collapsed behind a toggle on its
   * header — it opens on a click, or when the current page is one of its
   * pages. Default `true`; `false` keeps the group open like the resource
   * groups above it. Nothing to fold under `per-area` or with an
   * `x-docs.sidebar`.
   */
  objectsCollapsed?: boolean;
}

/**
 * API file type - can be a string, array of strings, or a map of strings
 */

/**
 * API information configuration
 */
export interface APIInfo {
  /**
   * The base url for all API endpoints. If baseUrl is an array, it will enable
   * for multiple base url options that the user can toggle.
   */
  baseUrl?: string;

  /** Authentication information */
  auth?: APIAuth;

  /**
   * The name of the authentication parameter used in the API playground.
   * If method is basic, the format should be [usernameName]:[passwordName]
   */
  name?: string;

  /**
   * The default value that's designed to be a prefisx for the authentication input field.
   * E.g. If an inputPrefix of AuthKey would inherit the default input result of the authentication field as AuthKey.
   */
  inputPrefix?: string;

  /** Request configuration */
  request?: APIInfoRequest;
}

/**
 * API authentication configuration
 */
export interface APIAuth {
  /** The authentication strategy used for all API endpoints */
  method: "bearer" | "basic" | "key";
}

/**
 * API request configuration
 */
export interface APIInfoRequest {
  /** Configurations for the auto-generated API request examples */
  example?: {
    /**
     * An array of strings that determine the order of the languages of the auto-generated request examples.
     * You can either define custom languages utilizing x-codeSamples or use our default languages which include
     * bash, python, javascript, php, go, java
     */
    languages?: string[];
  };
}

// ------ END  settings for API END ------

// ------ START  settings for integrations START ------
/**
 * Integrations configuration
 */
export interface Integrations {
  /**
   * Configurations to add third-party analytics integrations.
   * See full list of supported analytics here.
   */
  analytics?: IntegrationAnalytics;

  /**
   * Configurations to add third-party support integrations.
   */
  support?: IntegrationSupport;

  /**
   * Configurations to add third-party search integrations.
   * See full list of supported search here.
   */
  search?: IntegrationSearch;

  /**
   * A/B testing configuration
   */
  abtesting?: IntegrationABTesting;

  /**
   * Diagrams configuration
   */
  diagrams?: boolean | DiagramType[] | DiagramsConfig;

  /**
   * Edit link configuration
   */
  editLink?: EditLink;

  /**
   * Custom apps directory.
   */
  [".apps"]?: AppsDirectory;
}

export interface EditLink {
  /**
   * The base URL for the edit link
   */
  baseUrl: string;

  /**
   * The title for the edit link
   */
  title?: string;

  /**
   * The icon for the edit link
   */
  icon?: string;
}

// #region IntegrationAnalytics
/**
 * Analytics configuration
 */
export interface IntegrationAnalytics {
  /** LiveSession analytics configuration */
  livesession?: IntegrationAnalyticsLiveSession;
}

/**
 * LiveSession analytics configuration
 */
export interface IntegrationAnalyticsLiveSession {
  /** LiveSession's TrackID */
  trackId: string;
}
// #endregion IntegrationAnalytics

/**
 * Support configuration
 */
export interface IntegrationSupport {
  /** Chatwoot support configuration */
  chatwoot?: IntegrationSupportChatwoot;

  /** Intercom support configuration */
  intercom?: IntegrationSupportIntercom;

  /** Livechat support configuration */
  livechat?: IntegrationSupportLivechat;
}

/**
 * Chatwoot support configuration
 */
export interface IntegrationSupportChatwoot {
  /** Chatwoot website token */
  websiteToken: string;

  /** Chatwoot base URL */
  baseURL?: string;

  /** Chatwoot settings */
  chatwootSettings?: JSON;
}

/**
 * Intercom support configuration
 */
export interface IntegrationSupportIntercom {
  /** Intercom app ID */
  appId: string;

  /** Intercom API base */
  apiBase?: string;
}

export interface IntegrationSupportLivechat {
  /** Livechat license ID */
  licenseId: string;
}

/**
 * Search configuration
 */
export interface IntegrationSearch {
  /** Algolia search configuration */
  algolia?: {
    /** Algolia application ID */
    appId: string;

    /** Algolia API key */
    apiKey: string;
  };

  orama?:
    | {
        /** Orama endpoint */
        endpoint: string;

        /** Orama API key */
        apiKey: string;

        /** Orama suggestions */
        suggestions?: string[];
      }
    | boolean;
}

/**
 * A/B testing configuration
 */
export interface IntegrationABTesting {
  /**
   * Context max age in milliseconds
   */
  contextMaxAge?: number;

  /**
   * Context storage key used to store the context in the browser storage
   */
  contextStorageKey?: string;

  /**
   * Providers configuration
   */
  providers?: IntegrationABTestingProviders;
}

export interface IntegrationABTestingProviders {
  /**
   * GrowthBook configuration
   */
  growthbook?: IntegrationABTestingGrowthBook;

  /**
   * LaunchDarkly configuration
   */
  launchdarkly?: IntegrationABTestingLaunchDarkly;
}

export interface IntegrationABTestingGrowthBook {
  /**
   * GrowthBook API host
   */
  apiHost: string;

  /**
   * GrowthBook client key
   */
  clientKey: string;
}

export interface IntegrationABTestingLaunchDarkly {
  /**
   * LaunchDarkly environment key
   */
  env: string;
}

/**
 * Supported diagram types
 */
export type DiagramType = 'mermaid' | 'graphviz';

/**
 * Mermaid diagram rendering strategy
 */
export type MermaidStrategy = 'img-png' | 'img-svg' | 'inline-svg' | 'pre-mermaid';

/**
 * Mermaid diagram configuration
 */
export interface DiagramMermaidConfig {
  /**
   * Rendering strategy for Mermaid diagrams
   */
  strategy?: MermaidStrategy;
}

/**
 * Graphviz diagram configuration
 */
export interface DiagramGraphvizConfig {

}

/**
 * Diagrams configuration object
 */
export interface DiagramsConfig {
  /**
   * Mermaid diagram configuration
   * - `true`: Enable with default settings
   * - `{ strategy: 'img-svg' }`: Enable with custom settings
   */
  mermaid?: boolean | DiagramMermaidConfig;

  /**
   * Graphviz diagram configuration
   * - `true`: Enable with default settings
   * - `{ engine: 'neato' }`: Enable with custom settings
   */
  graphviz?: boolean | DiagramGraphvizConfig;

  /**
   * Detailed diagram config, useful for e.g setting diagram's interactive.
   */
  [".config"]?: {
    interactive?: boolean
  }
}

export interface AppsDirectory {
  /**
   * Github star app configuration.
   */
  githubStar?: IntegrationAppGithubStar;

  /**
   * Supademo app configuration.
   */
  supademo?: IntegrationAppSupademo;
}

export interface IntegrationAppGithubStar {
  /**
   * The title of the Github button
   */
  title: string;

  /**
   * The label of the Github Button
   */
  label?: string;

  /**
   * The href of the Github project
   */
  href: string;

  /**
   * The data-show-count of the Github project
   */
  dataShowCount?: boolean;

  /**
   * The data-icon of the Github button
   */
  dataIcon?: string;

  /**
   * The data-size of the Github button
   */
  dataSize?: string;

  /**
   * The aria-label of the Github button
   */
  ariaLabel?: string;
}

export interface IntegrationAppSupademo {
  /**
   * The Supademo API key
   */
  apiKey: string;
}

// ------ END  settings for integrations END ------

// ------ START  settings for plugins START ------

/**
 * Plugin configuration
 *
 * @example
 * 1)
 * {
 *  plugins: [
 *    "livesession",
 *  ]
 * }
 *
 * or 2)
 * {
 *  plugins: [
 *    [
 *      "livesession",
 *      "accountID.websiteID",
 *      {
 *          keystrokes: true
 *      }
 *    ]
 *  ]
 * }
 *
 * @example [audience:dev]
 * You can also use the type to define the plugin config in your code:
 *
 * const livesessionPlugin: PluginConfig<"livesession", [string, { keystrokes: boolean }]> = [
 *    "livesession",
 *    "accountID.websiteID",
 *    {
 *        keystrokes: true
 *    }
 * ]
 */
export type Plugins = (string | PluginConfig)[];

export type PluginConfig<
  PluginName extends string = string,
  PluginArgs extends unknown[] = unknown[],
> = [PluginName, ...PluginArgs];

// ------ END  settings for plugins END ------

// ------ START  settings for redirecs START ------
/**
 * Redirects configuration
 */
export interface Redirects {
  /** Source path to redirect from */
  source: string;

  /** Destination path to redirect to */
  destination: string;
}

/**
 * SEO configuration
 */
export interface SEO {
  /**
   * Domain name
   */
  domain?: string;

  /**
   * Meta tags
   */
  metatags?: { [tag: string]: string }; // TODO: in the future type-safe
}

/**
 * AI configuration
 */
export interface AI {
  /**
   * LLMs txt configuration
   *
   *
   * @example
   * ```json
   * {
   *   "title": "LLMs txt",
   *   "domain": "https://www.example.com",
   *   "summary": "Summary of the LLMs txt",
   *   "sections": { "section1": { "title": "Section 1", "url": "https://www.example.com", "description": "Description of section 1" } }
   * }
   * ```
   *
   * or
   * @example
   * ```json
   * "llmsTxt": "llms.txt"
   * ```
   *
   * or
   * @example
   * ```json
   * "llmsTxt": "# LLMs txt \n ## Section 1 \n ## Section 2 \n ### Section 2"
   * ```
   *
   */
  llmsTxt?: false | LLMsTxt | llmsTxtString;
}

/**
 * LLMs txt as a path to a file or a llms.txt content
 */
export type llmsTxtString = string;

// #region LLMsTxt
/**
 * LLMs txt configuration
 */
export interface LLMsTxt {
  /**
   * Title of the LLMs txt
   * @example "LLMs txt"
   */
  title: string;

  /**
   * Base URL of the LLMs txt
   */
  baseUrl: string;

  /**
   * Description of the LLMs txt
   */
  summary?: string;

  /**
   * Sections of the LLMs txt
   */
  sections?: LLMsTxtSectionMap;
}
// #endregion LLMsTxt

export type LLMsTxtSectionMap = { [section: string]: {
    /**
     * Title of the section
     * @example "Section 1"
     */
    title: string;

    /**
     * URL of the section
     * @example "https://www.example.com"
     */
    url: string;

    /**
     * Description of the section
     * @example "Description of section 1"
     */
    description: string;
} };

/**
 * Advanced configuration
 */
export interface Advanced {
  /**
   * Mount the site under a URL prefix, e.g. `"/docs"` or `"/docs/reference"`.
   *
   * Every route, raw file (`llms.txt`, the `.md` twins) and asset URL carries
   * the prefix, and `xyd build` writes the whole site under
   * `.xyd/build/client/<basename>/` — a self-contained tree to serve at that
   * path. The Vite `base` defaults to `<basename>/`; set `advanced.vite.base`
   * to serve the assets from somewhere else.
   *
   * @example "/docs"
   */
  basename?: string;

  /**
   * Custom Vite configuration overrides.
   * Merged with xyd's internal Vite config.
   * @see https://vitejs.dev/config/
   */
  vite?: ViteUserConfig;
}

// ------ END  settings for redirects END ------

// ------ START settings for engine START ------
/**
 * Engine configuration
 */
export interface Engine {
  /**
   * Path aliases for imports. Avoid long relative paths by creating shortcuts.
   *
   * @example
   * ```json
   * {
   *   "paths": {
   *     "@my-package/*": ["../my-package/src/*"],
   *     "@livesession-go/*": ["https://github.com/livesession/livesession-go/*"]
   *   }
   * }
   * ```
   *
   * Usage:
   * ```typescript
   * // Instead of
   * @importCode("../../../my-package/src/components/Badge.tsx")
   *
   * // Use
   * @importCode("@my-package/src/components/Badge.tsx")
   * ```
   */
  paths?: EnginePaths;

  /**
   *
   * Uniform configuration
   *
   */
  uniform?: EngineUniform;
}

export type EnginePaths = { [key: string]: string[] };

export type EngineUniform = {
  /**
   * If `true` then virtual pages will not created and generated content will be stored on disk
   */
  store?: boolean;
};

// ------ END  settings for config END ------

/**
 * JSON representation of a component.
 */
export interface JSONComponent {
  /**
   * The component type, e.g. "Button", "Card", etc.
   */
  component: string;

  /**
   * The component's children, which can be a string, an array of strings, or an array of JSONComponent objects.
   */
  props?: Record<string, any>;
}

/**
 * A type that can be used to represent a component-like structure.
 */
export type ComponentLike = React.JSX.Element | JSONComponent | string;

export interface ThemeColors {
  colorScheme: string;
  foreground: string;
  background: string;
  lighter: {
    inlineBackground: string;
  };
  editor: {
    background: string;
    foreground: string;
    lineHighlightBackground: string;
    rangeHighlightBackground: string;
    infoForeground: string;
    selectionBackground: string;
  };
  focusBorder: string;
  tab: {
    activeBackground: string;
    activeForeground: string;
    inactiveBackground: string;
    inactiveForeground: string;
    border: string;
    activeBorder: string;
    activeBorderTop: string;
  };
  editorGroup: {
    border: string;
  };
  editorGroupHeader: {
    tabsBackground: string;
  };
  editorLineNumber: {
    foreground: string;
  };
  input: {
    background: string;
    foreground: string;
    border: string;
  };
  icon: {
    foreground: string;
  };
  sideBar: {
    background: string;
    foreground: string;
    border: string;
  };
  list: {
    activeSelectionBackground: string;
    activeSelectionForeground: string;
    hoverBackground: string;
    hoverForeground: string;
  };
}

export interface UserPreferences {
  themeColors?: ThemeColors;
}

// ------ START settings for access control START ------
// #region AccessControl

/**
 * Access control configuration for protecting documentation pages.
 * Protected page content is excluded from HTML (SSR) output and loaded
 * as separate JS chunks only after authentication succeeds.
 */
export interface AccessControl {
  /** Authentication provider configuration */
  provider: AccessControlProviderOAuth | AccessControlProviderJWT | AccessControlProviderCustom;

  /**
   * Default access level for all pages.
   * "protected" = all pages require auth unless marked public.
   * "public" = all pages are public unless marked protected.
   * @default "public"
   */
  defaultAccess?: "public" | "protected";

  /** Pattern-based access rules, evaluated in order. First match wins. */
  rules?: AccessControlRule[];

  /**
   * Login page configuration.
   * - String: path to a custom component (e.g., "./my-login.tsx").
   *   The component receives useAccessControl() context automatically.
   * - Object: configuration for the built-in login page.
   *
   * @example
   * // Custom component
   * "login": "./custom-login.tsx"
   *
   * // Built-in with config
   * "login": { "title": "Sign in", "logo": "/logo.svg" }
   */
  login?: string | AccessControlLoginConfig;

  /**
   * Behavior when user is unauthorized.
   * "redirect" sends to login page.
   * "404" shows not-found page (hides existence of protected page).
   * @default "redirect"
   */
  unauthorizedBehavior?: "redirect" | "404";

  /** Deployment platform for server-side content protection */
  deploy?: AccessControlDeployConfig;

  /** Session/token configuration */
  session?: AccessControlSessionConfig;
}

export interface AccessControlProviderJWT {
  type: "jwt";
  /** URL to redirect unauthenticated users for login */
  loginUrl: string;
  /** Callback path where JWT is delivered via hash fragment. @default "/auth/jwt-callback" */
  callbackPath?: string;
  /** JWT signing algorithm. @default "HS256" */
  algorithm?: "EdDSA" | "RS256" | "HS256";
  /** JWKS URL for key verification (EdDSA/RS256) */
  jwksUrl?: string;
  /** Shared secret for HS256 verification. Use $ENV_VAR syntax. */
  secret?: string;
  /** JWT claim name containing user groups/roles */
  groupsClaim?: string;
}

export interface AccessControlProviderOAuth {
  type: "oauth";
  /** OAuth 2.0 authorization URL */
  authorizationUrl: string;
  /** OAuth 2.0 token endpoint URL */
  tokenUrl: string;
  /** OAuth 2.0 client ID. Use $ENV_VAR syntax for secrets. */
  clientId: string;
  /** OAuth 2.0 scopes to request */
  scopes?: string[];
  /** Callback path for OAuth redirect. @default "/auth/callback" */
  callbackPath?: string;
  /** URL to fetch user info after auth (provides groups) */
  userInfoUrl?: string;
  /** Field in user info response containing groups/roles */
  groupsClaim?: string;
}

export interface AccessControlProviderCustom {
  type: "custom";
  /** Path to custom auth handler module */
  handler: string;
}

export interface AccessControlRule {
  /** Glob pattern matching page paths */
  match: string;
  /** Access level for matched pages */
  access: "public" | "protected";
  /** Groups allowed access (only for "protected" access) */
  groups?: string[];
}

export interface AccessControlLoginConfig {
  /** Custom login page (path to mdx file) */
  page?: string;
  /** Logo to display on the default login page */
  logo?: string;
  /** Title text on the login page */
  title?: string;
  /** Description text on the login page */
  description?: string;
  /** Background image URL for the login page */
  backgroundImage?: string;
}

export interface AccessControlDeployConfig {
  /** Target deployment platform */
  platform: "netlify-edge" | "vercel-edge" | "cloudflare-edge" | "node-edge";
}

export interface AccessControlSessionConfig {
  /** Session duration in seconds. @default 86400 (24h) */
  maxAge?: number;
  /** Cookie/storage key name. @default "xyd-auth-token" */
  cookieName?: string;
}

// #endregion
// ------ END settings for access control END ------

// ------ START ViteUserConfigInline (for schema generation) START ------
/**
 * Schema-safe subset of Vite's UserConfig.
 * Used by the schema generator since the real vite types can't be resolved.
 * @internal
 */
export interface ViteUserConfigInline {
  root?: string;
  base?: string;
  mode?: string;
  publicDir?: string | false;
  cacheDir?: string;
  envDir?: string;
  envPrefix?: string | string[];
  logLevel?: 'info' | 'warn' | 'error' | 'silent';
  clearScreen?: boolean;
  appType?: 'spa' | 'mpa' | 'custom';
  server?: {
    host?: string | boolean;
    port?: number;
    strictPort?: boolean;
    https?: boolean;
    open?: string | boolean;
    cors?: boolean;
    headers?: Record<string, string>;
    allowedHosts?: string[] | true;
  };
  preview?: {
    host?: string | boolean;
    port?: number;
    strictPort?: boolean;
    open?: string | boolean;
  };
  build?: {
    target?: string | string[];
    outDir?: string;
    assetsDir?: string;
    assetsInlineLimit?: number;
    cssCodeSplit?: boolean;
    sourcemap?: boolean | 'inline' | 'hidden';
    minify?: boolean | 'esbuild' | 'terser';
    emptyOutDir?: boolean;
    reportCompressedSize?: boolean;
    chunkSizeWarningLimit?: number;
  };
  resolve?: {
    alias?: Record<string, string>;
    dedupe?: string[];
    conditions?: string[];
    mainFields?: string[];
    extensions?: string[];
    preserveSymlinks?: boolean;
  };
  define?: Record<string, any>;
}
// ------ END ViteUserConfigInline END ------
