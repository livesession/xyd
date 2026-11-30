import type { Metadata } from "./types/metadata";
import type { Navigation, PageURL, Settings } from "./types/settings";
import type {
  ContentVersionOption,
  ContextControl,
  ContextControlAction,
  ContextControlActionName,
  ContextControlAppearance,
  ContextControlContentVersion,
  ContextControlInstall,
  ContextControlMCP,
  ContextControls,
  InstallClientName,
  InstallTab,
} from "./types/context-controls";

// ---------------------------------------------------------------------------
// Page context controls resolver — PURE string/object work (no fs, no DOM):
// runs identically server- and client-side on both engines. The framework's
// `useContextControls()` feeds it `useSettings()` + `useMetadata()` + the
// current slug; themes render the result per appearance slot.
// ---------------------------------------------------------------------------

/** A control normalized to its typed object form (shorthands expanded,
 * defaults filled). `appearance` is always set. */
export type ResolvedContextControl = Exclude<ContextControl, string> & {
  appearance: ContextControlAppearance;
};

const ACTION_NAMES: ContextControlActionName[] = ["copy", "view-markdown", "chatgpt", "claude", "cursor", "vscode"];

const DEFAULTS: Record<string, { label: string; icon: string; description: string }> = {
  copy: { label: "Copy page", icon: "copy", description: "Copy the page as Markdown" },
  "view-markdown": { label: "View as Markdown", icon: "file-text", description: "Open the raw Markdown" },
  chatgpt: { label: "Open in ChatGPT", icon: "message-circle", description: "Ask ChatGPT about this page" },
  claude: { label: "Open in Claude", icon: "sparkles", description: "Ask Claude about this page" },
  mcp: { label: "Copy MCP server URL", icon: "server", description: "Connect the docs MCP server" },
  cursor: { label: "Connect to Cursor", icon: "mouse-pointer-2", description: "Install the MCP server in Cursor" },
  vscode: { label: "Connect to VS Code", icon: "code", description: "Install the MCP server in VS Code" },
  dropdown: { label: "Page actions", icon: "", description: "" },
  install: { label: "Install", icon: "download", description: "" },
  "content-version": { label: "", icon: "", description: "" },
  custom: { label: "", icon: "", description: "" },
};

/** The coding agents an install tab knows by name, with their titles (the
 * UI brings their icons). */
export const INSTALL_CLIENTS: Record<InstallClientName, { title: string }> = {
  "claude-code": { title: "Claude Code" },
  codex: { title: "Codex" },
  cursor: { title: "Cursor" },
  vscode: { title: "VS Code" },
  antigravity: { title: "Antigravity" },
  gemini: { title: "Gemini CLI" },
  windsurf: { title: "Windsurf" },
  copilot: { title: "GitHub Copilot" },
};

/** Whether `value` names a known install client. */
export function isInstallClient(value: unknown): value is InstallClientName {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(INSTALL_CLIENTS, value);
}

/** An install tab's title: its own, else its known client's. */
export function installTabTitle(tab: InstallTab): string {
  return tab.title || (tab.client && isInstallClient(tab.client) ? INSTALL_CLIENTS[tab.client].title : "");
}

/** Default display metadata for a control type (label/icon/description). */
export function contextControlDefaults(type: string) {
  return DEFAULTS[type] ?? { label: type, icon: "", description: "" };
}

function isActionName(value: unknown): value is ContextControlActionName {
  return typeof value === "string" && (ACTION_NAMES as string[]).includes(value);
}

/** Expand a bare-string shorthand / validate a typed control. Invalid entries
 * (unknown shorthand, mcp without a url, dropdown without controls, an
 * install panel without a valid tab, …) return null and are dropped. A
 * `cursor` / `vscode` control without a URL passes here: the resolver fills
 * it from the page's `mcp` control, or drops it. */
function normalizeControl(control: ContextControl): Exclude<ContextControl, string> | null {
  if (typeof control === "string") {
    return isActionName(control) ? { type: control } : null;
  }
  if (!control || typeof control !== "object" || typeof (control as { type?: unknown }).type !== "string") {
    return null;
  }
  switch (control.type) {
    case "copy":
    case "view-markdown":
    case "chatgpt":
    case "claude":
    case "cursor":
    case "vscode":
      return control;
    case "mcp":
      return control.options?.url ? control : null;
    case "dropdown": {
      const nested = (control.options?.controls ?? [])
        .map((c) => normalizeControl(c))
        .filter((c): c is ContextControlAction => !!c && c.type !== "dropdown"
          && c.type !== "install" && c.type !== "content-version" && c.type !== "custom");
      if (!nested.length) return null;
      return {
        ...control,
        options: { controls: nested, ...(control.options?.split ? { split: true } : {}) },
      };
    }
    case "install": {
      const tabs = (Array.isArray(control.options?.tabs) ? control.options.tabs : []).filter(
        (tab): tab is InstallTab =>
          !!tab && typeof tab === "object"
          && typeof tab.code === "string" && tab.code.trim() !== ""
          && installTabTitle(tab) !== "",
      );
      if (!tabs.length) return null;
      return { ...control, options: { ...control.options, tabs } } as ContextControlInstall;
    }
    case "content-version": {
      const versions = control.options?.versions ?? [];
      if (!versions.length) return null;
      // one mode per control: every version has `page` (navigate), or no
      // version has `page` and at least one has `source` (same-URL swap; a
      // sourceless version is the host page's own content).
      const navigateMode = versions.every((v) => !!v.page);
      const swapMode = versions.every((v) => !v.page) && versions.some((v) => !!v.source);
      return navigateMode || swapMode ? control : null;
    }
    case "custom":
      return control.component ? control : null;
    default:
      return null;
  }
}

const stripSlash = (s: string) => s.replace(/^\/+/, "");

/** Find the sidebar leaf entry for `slug` carrying `contextControls` — walks
 * `navigation.sidebar` and every `languages[].sidebar`. Leaf forms that carry
 * controls: `{ page, contextControls }` (incl. source pages, normalized or
 * not) and the virtual object form. */
export function findSidebarContextControls(
  navigation: Navigation | undefined | null,
  slug: string,
): ContextControls | undefined {
  if (!navigation) return undefined;
  const want = stripSlash(slug);

  let found: ContextControls | undefined;
  const visit = (entry: PageURL | unknown) => {
    if (found || !entry || typeof entry !== "object") return;
    const e = entry as Record<string, unknown>;
    if (Array.isArray(e.pages)) {
      for (const child of e.pages) visit(child);
      return;
    }
    if (typeof e.page === "string" && Array.isArray(e.contextControls)) {
      if (stripSlash(e.page) === want) found = e.contextControls as ContextControls;
    }
  };

  for (const item of navigation.sidebar || []) visit(item);
  for (const lang of navigation.languages || []) {
    for (const item of lang.sidebar || []) visit(item);
  }
  return found;
}

/**
 * Resolve the context controls for a page. Precedence (REPLACE, not merge):
 * sidebar entry > frontmatter (`metadata.contextControls`) > global
 * (`components.contextControls`). An empty array at a higher level opts the
 * page out entirely. Shorthands are expanded; invalid entries dropped;
 * `appearance` defaults to `"header"`. A `cursor` / `vscode` control takes
 * the URL and name it lacks from the page's first `mcp` control (a top-level
 * one or a dropdown row), and is dropped when there is none; its name
 * defaults to the URL's host.
 */
export function resolveContextControls(
  settings: Settings | undefined | null,
  metadata: Metadata | undefined | null,
  slug: string,
): ResolvedContextControl[] {
  const fromSidebar = findSidebarContextControls(settings?.navigation, slug);
  const declared =
    fromSidebar ?? metadata?.contextControls ?? settings?.components?.contextControls;
  if (!declared) return [];

  const normalized = declared
    .map((control) => normalizeControl(control))
    .filter((control): control is Exclude<ContextControl, string> => !!control);
  const mcp = firstMCP(normalized);

  const resolved: ResolvedContextControl[] = [];
  for (const control of normalized) {
    const withServer = withMCPServer(control, mcp);
    if (!withServer) continue;
    resolved.push({
      ...withServer,
      appearance: withServer.appearance ?? "header",
    });
  }
  return resolved;
}

/** The page's first `mcp` control: a top-level one or a dropdown row. */
function firstMCP(controls: Exclude<ContextControl, string>[]): ContextControlMCP | undefined {
  for (const control of controls) {
    if (control.type === "mcp") return control;
    if (control.type === "dropdown") {
      const row = control.options.controls.find(
        (c): c is ContextControlMCP => typeof c === "object" && c.type === "mcp",
      );
      if (row) return row;
    }
  }
  return undefined;
}

/** A `cursor` / `vscode` control with its server filled in from `mcp`
 * (null: no URL anywhere — dropped), a dropdown with its rows filled in the
 * same way (null when no row is left), any other control as it is. */
function withMCPServer<C extends Exclude<ContextControl, string>>(
  control: C,
  mcp: ContextControlMCP | undefined,
): C | null {
  if (control.type === "cursor" || control.type === "vscode") {
    const url = control.options?.url || mcp?.options.url;
    if (!url) return null;
    const name = control.options?.name || mcp?.options.name || mcpServerName(url);
    return { ...control, options: { url, name } } as C;
  }
  if (control.type === "dropdown") {
    const rows = control.options.controls
      .map((row) => (typeof row === "object" ? withMCPServer(row, mcp) : row))
      .filter((row): row is NonNullable<typeof row> => !!row);
    if (!rows.length) return null;
    return { ...control, options: { ...control.options, controls: rows } } as C;
  }
  return control;
}

/** An MCP server's default name in a client's configuration: the URL's host
 * (`mcp.example.com`), or `docs` for a URL without one. */
export function mcpServerName(url: string): string {
  try {
    return new URL(url).hostname || "docs";
  } catch {
    return "docs";
  }
}

/** UTF-8 → base64, the same in a browser and on a server. */
function base64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

/** Cursor's install deep link for a remote MCP server:
 * `cursor://anysphere.cursor-deeplink/mcp/install?name=<name>&config=<base64
 * of {"url": <url>}>`. */
export function cursorMCPInstallLink(name: string, url: string): string {
  const config = base64(JSON.stringify({ url }));
  return `cursor://anysphere.cursor-deeplink/mcp/install?name=${encodeURIComponent(name)}&config=${encodeURIComponent(config)}`;
}

/** VS Code's install deep link for a remote MCP server:
 * `vscode:mcp/install?<the URL-encoded {"name", "type": "http", "url"}>`. */
export function vscodeMCPInstallLink(name: string, url: string): string {
  return `vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name, type: "http", url }))}`;
}

/** Whether a page is a generated API reference page (its frontmatter names an
 * `openapi`, `graphql`, `mcp` or `cli` source): the reference draws the
 * page's title, and its `header` controls sit on that title's line. */
export function isReferencePage(metadata: Metadata | undefined | null): boolean {
  return !!(metadata?.openapi || metadata?.graphql || metadata?.mcp || metadata?.cli);
}

/** The page's raw Markdown URL — `<basename>/<slug>.md` — what the copy,
 * view-markdown, ChatGPT and Claude actions read. */
export function pageMarkdownPath(basename: string | undefined | null, slug: string): string {
  const base = (basename || "").replace(/\/+$/, "");
  const prefix = base && base !== "/" ? (base.startsWith("/") ? base : `/${base}`) : "";
  return `${prefix}/${slug.replace(/^\/+/, "") || "index"}.md`;
}

// ── content-version same-URL swap ───────────────────────────────────────────

export const CONTENT_VERSION_DEFAULT_PARAM = "version";

/** The stable id a version is selected by (`?<queryParam>=<value>`). */
export function contentVersionValue(version: ContentVersionOption): string {
  return version.value ?? version.title.toLowerCase().trim().replace(/\s+/g, "-");
}

/** True when a content-version control runs in same-URL swap mode. */
export function isContentVersionSwap(control: ContextControlContentVersion): boolean {
  const versions = control.options?.versions ?? [];
  return versions.every((v) => !v.page) && versions.some((v) => !!v.source);
}

export interface ContentVersionSwap {
  /** The query param name (configurable via `options.queryParam`). */
  queryParam: string;
  /** The selected version's value. */
  value: string;
  /** The markdown source to compile INSTEAD of the page's own file —
   * undefined when the selected version is the host content. */
  source?: string;
}

/**
 * Loader-side resolution for same-URL content swapping: given the page's
 * resolved controls and the request's query string, which markdown source
 * should render? null when the page has no swap-mode control. Pure — both
 * engines' loaders and the client call it identically.
 */
export function resolveContentVersionSwap(
  settings: Settings | undefined | null,
  metadata: Metadata | undefined | null,
  slug: string,
  search: string | URLSearchParams | undefined | null,
): ContentVersionSwap | null {
  const controls = resolveContextControls(settings, metadata, slug);
  const control = controls.find(
    (c): c is Extract<ResolvedContextControl, { type: "content-version" }> =>
      c.type === "content-version" && isContentVersionSwap(c),
  );
  if (!control) return null;

  const queryParam = control.options.queryParam ?? CONTENT_VERSION_DEFAULT_PARAM;
  const params = typeof search === "string" ? new URLSearchParams(search) : (search ?? new URLSearchParams());
  const requested = params.get(queryParam);

  const versions = control.options.versions;
  const selected = (requested && versions.find((v) => contentVersionValue(v) === requested)) || versions[0];
  return {
    queryParam,
    value: contentVersionValue(selected),
    source: selected.source || undefined,
  };
}
