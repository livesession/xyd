import React, { useEffect, useState } from "react";
import { useLocation } from "react-router";

import {
    CONTENT_VERSION_DEFAULT_PARAM,
    contentVersionValue,
    contextControlDefaults,
    cursorMCPInstallLink,
    installTabTitle,
    isContentVersionSwap,
    isInstallClient,
    pageMarkdownPath,
    resolveContextControls,
    vscodeMCPInstallLink,
    type ComponentPageImport,
    type ContextControlAction,
    type ContextControlAppearance,
    type InstallClientName,
    type InstallTab,
    type ResolvedContextControl,
} from "@xyd-js/core";
import { Button, Icon } from "@xyd-js/components/writer";
import {
    AgentIcon,
    ContextDropdown,
    ContextInstall,
    isAgentIconName,
    type AgentIconName,
    type ContextDropdownItem,
} from "@xyd-js/ui";
import { useUXEvents } from "@xyd-js/analytics";

import { useComponents, useMetadata, useRawPage, useSettings } from "../contexts";

/** Current page slug (basename-stripped, no leading slash) — the key space
 * shared by sidebar `page` entries and content-version `page` targets. */
function useCurrentSlug(): string {
    const location = useLocation()
    const settings = useSettings()
    let pathname = location?.pathname || ""
    const basename = settings?.advanced?.basename
    if (basename && basename !== "/" && pathname.startsWith(basename)) {
        pathname = pathname.slice(basename.length)
    }
    return pathname.replace(/^\/+/, "").replace(/\/+$/, "")
}

/** The page context controls resolved for the current page, filtered by slot. */
export function useContextControls(appearance?: ContextControlAppearance): ResolvedContextControl[] {
    const settings = useSettings()
    const metadata = useMetadata()
    const slug = useCurrentSlug()
    const controls = resolveContextControls(settings, metadata, slug)
    return appearance ? controls.filter(c => c.appearance === appearance) : controls
}

/**
 * Page context controls for ONE appearance slot (`header` | `toc-top` |
 * `toc-bottom`) — contextual page actions, dropdown groups (a plain menu or
 * a split button), install panels, the content-version switcher, and custom
 * components. Renders nothing when the slot is empty, so themes mount it
 * unconditionally. `placement="title"`: the controls of a title's line (an
 * API reference page's), aligned to its end. A content page's `header` slot
 * goes right before the page's content: when that opens with an h1, the
 * content decorator's styles put the slot on the h1's line, at its end.
 */
export function FwContextControls({ appearance, placement }: {
    appearance: ContextControlAppearance
    placement?: "title"
}) {
    const controls = useContextControls(appearance)
    if (!controls.length) return null

    return <div
        part="context-controls"
        data-appearance={appearance}
        data-placement={placement}
        style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
            alignItems: "center",
            ...(placement === "title" ? { justifyContent: "flex-end" } : {}),
        }}
    >
        {controls.map((control, i) => <$Control key={i} control={control} />)}
    </div>
}

function $Control({ control }: { control: ResolvedContextControl }) {
    switch (control.type) {
        case "copy":
        case "view-markdown":
        case "chatgpt":
        case "claude":
        case "mcp":
        case "cursor":
        case "vscode":
            return <$ActionButton control={control} />
        case "dropdown":
            return <$Dropdown control={control} />
        case "install":
            return <$Install control={control} />
        case "content-version":
            return <$ContentVersion control={control} />
        case "custom":
            return <$Custom control={control} />
        default:
            return null
    }
}

// ── icons ───────────────────────────────────────────────────────────────────

/** The built-in agent icon an action shows when it names none. */
const ACTION_AGENT_ICONS: Partial<Record<string, AgentIconName>> = {
    chatgpt: "openai",
    claude: "claude",
    cursor: "cursor",
    vscode: "vscode",
}

/** The built-in icon of each known install client. */
const CLIENT_AGENT_ICONS: Record<InstallClientName, AgentIconName> = {
    "claude-code": "claude",
    codex: "codex",
    cursor: "cursor",
    vscode: "vscode",
    antigravity: "antigravity",
    gemini: "gemini",
    windsurf: "windsurf",
    copilot: "copilot",
}

/** Resolve an icon NAME to an element HERE (framework) — xyd-ui bundles its
 * own copy of the Icon context, so strings passed down never resolve.
 * `agent:<name>` is a built-in agent icon (`agent:claude`, `agent:vscode`). */
function iconNode(name?: string, size = 18): React.ReactElement | undefined {
    if (!name) return undefined
    const agent = name.startsWith("agent:") ? name.slice("agent:".length) : undefined
    if (agent !== undefined) {
        return isAgentIconName(agent) ? <AgentIcon name={agent} size={size} /> : undefined
    }
    return <Icon name={name} size={size} />
}

/** An action's icon: its own, else its built-in agent icon, else the
 * default one. */
function actionIcon(action: ContextControlAction, size = 18): React.ReactElement | undefined {
    if (action.icon) return iconNode(action.icon, size)
    const agent = ACTION_AGENT_ICONS[action.type]
    if (agent) return <AgentIcon name={agent} size={size} />
    return iconNode(contextControlDefaults(action.type).icon, size)
}

/** An install tab's icon: its own, else its known client's. */
function tabIcon(tab: InstallTab): React.ReactElement | undefined {
    if (tab.icon) return iconNode(tab.icon, 16)
    if (tab.client && isInstallClient(tab.client)) {
        return <AgentIcon name={CLIENT_AGENT_ICONS[tab.client]} size={16} />
    }
    return undefined
}

// ── actions ─────────────────────────────────────────────────────────────────

/** The page's raw-Markdown URL (`<basename>/<slug>.md`) and the prompt that
 * hands it to an assistant. */
function usePageMarkdown() {
    const settings = useSettings()
    const slug = useCurrentSlug()
    const path = pageMarkdownPath(settings?.advanced?.basename, slug)
    const absolute = typeof window === "undefined" ? path : `${window.location.origin}${path}`
    return { path, prompt: encodeURIComponent(`Read ${absolute} so I can ask questions about it.`) }
}

/** The menu row / button of one action control: a link (view-markdown,
 * ChatGPT, Claude, the Cursor and VS Code install deep links) or a
 * clipboard write (copy, mcp). */
function useActionItems(actions: ContextControlAction[]): (ContextDropdownItem & { copies?: boolean })[] {
    const rawPage = useRawPage()
    const ux = useUXEvents()
    const markdown = usePageMarkdown()

    return actions.map((action, i) => {
        const defaults = contextControlDefaults(action.type)
        const base = {
            value: `${action.type}-${i}`,
            label: action.label ?? defaults.label,
            description: action.description ?? defaults.description,
            icon: actionIcon(action),
        }
        switch (action.type) {
            case "copy":
                return {
                    ...base,
                    copies: true,
                    onSelect: () => {
                        navigator.clipboard.writeText(rawPage || "")
                        ux.docs.copy_page({})
                    },
                }
            case "view-markdown":
                return { ...base, href: markdown.path, external: true }
            case "chatgpt":
                return { ...base, href: `https://chatgpt.com/?q=${markdown.prompt}`, external: true }
            case "claude":
                return { ...base, href: `https://claude.ai/new?q=${markdown.prompt}`, external: true }
            case "mcp":
                return { ...base, copies: true, onSelect: () => navigator.clipboard.writeText(action.options.url) }
            case "cursor":
            case "vscode": {
                // the resolver filled the server in (or dropped the control)
                const { url = "", name = "" } = action.options ?? {}
                const href = action.type === "cursor" ? cursorMCPInstallLink(name, url) : vscodeMCPInstallLink(name, url)
                return { ...base, href, external: true }
            }
        }
    })
}

/** `true` for two seconds after `flash()` — a copy action's check mark. */
function useFlash(): [boolean, () => void] {
    const [on, setOn] = useState(false)
    useEffect(() => {
        if (!on) return
        const timer = setTimeout(() => setOn(false), 2000)
        return () => clearTimeout(timer)
    }, [on])
    return [on, () => setOn(true)]
}

function $ActionButton({ control }: { control: ContextControlAction & { appearance: string } }) {
    const [done, flash] = useFlash()
    const [item] = useActionItems([control])
    const icon = done ? <Icon name="check" size={12} /> : actionIcon(control, 12)

    if (item.href) {
        const newTab = /^https?:/i.test(item.href)
        return <a
            href={item.href}
            target={newTab ? "_blank" : undefined}
            rel={newTab ? "noopener noreferrer" : undefined}
            part="context-control-action"
        >
            <Button icon={icon}>{item.label}</Button>
        </a>
    }
    return <Button
        icon={icon}
        onClick={() => {
            item.onSelect?.()
            if (item.copies) flash()
        }}
    >{item.label}</Button>
}

function $Dropdown({ control }: { control: Extract<ResolvedContextControl, { type: "dropdown" }> }) {
    // normalizeControl guarantees nested entries are typed actions.
    const actions = control.options.controls as ContextControlAction[]
    const defaults = contextControlDefaults("dropdown")
    const items = useActionItems(actions)
    const [done, flash] = useFlash()

    if (!control.options.split) {
        return <ContextDropdown
            label={control.label ?? defaults.label}
            icon={iconNode(control.icon)}
            items={items}
        />
    }

    // A split button: the first row's action on the button itself — a copy
    // shows its check mark there for two seconds — every row behind the chevron.
    const [first] = items
    const primary: ContextDropdownItem = {
        ...first,
        icon: done ? <Icon name="check" size={16} /> : actionIcon(actions[0], 16),
        onSelect: first.onSelect
            ? () => {
                first.onSelect?.()
                if (first.copies) flash()
            }
            : undefined,
    }
    return <ContextDropdown
        label={control.label ?? defaults.label}
        items={items}
        primary={primary}
    />
}

// ── install ─────────────────────────────────────────────────────────────────

function $Install({ control }: { control: Extract<ResolvedContextControl, { type: "install" }> }) {
    const defaults = contextControlDefaults("install")
    const tabs = control.options.tabs.map((tab, i) => ({
        value: `${tab.client || "custom"}-${i}`,
        title: installTabTitle(tab),
        icon: tabIcon(tab),
        code: tab.code,
    }))

    return <ContextInstall
        label={control.label ?? defaults.label}
        icon={iconNode(control.icon ?? defaults.icon, 16)}
        description={control.options.description}
        link={control.options.link}
        tabs={tabs}
    />
}

// ── content-version ─────────────────────────────────────────────────────────

function $ContentVersion({ control }: { control: Extract<ResolvedContextControl, { type: "content-version" }> }) {
    const slug = useCurrentSlug()
    const location = useLocation()
    const versions = control.options.versions

    if (isContentVersionSwap(control)) {
        // Same-URL swap mode: selection lives in the (configurable) query
        // param; the loaders compile the selected version's `source`, so the
        // pathname never changes and deep links render the variant directly.
        const queryParam = control.options.queryParam ?? CONTENT_VERSION_DEFAULT_PARAM
        const params = new URLSearchParams(location?.search || "")
        const requested = params.get(queryParam)
        const current = versions.find(v => contentVersionValue(v) === requested) ?? versions[0]

        const items: ContextDropdownItem[] = versions.map((v, i) => {
            const value = contentVersionValue(v)
            const next = new URLSearchParams(location?.search || "")
            if (i === 0) next.delete(queryParam) // default keeps the URL clean
            else next.set(queryParam, value)
            const qs = next.toString()
            return {
                value,
                label: v.title,
                description: v.description,
                icon: iconNode(v.icon),
                href: `${location?.pathname || `/${slug}`}${qs ? `?${qs}` : ""}`,
            }
        })

        return <ContextDropdown
            label={control.label ?? current.title}
            icon={iconNode(control.icon ?? current.icon)}
            value={contentVersionValue(current)}
            items={items}
        />
    }

    const current = versions.find(v => (v.page || "").replace(/^\/+/, "") === slug) ?? versions[0]

    const items: ContextDropdownItem[] = versions.map(v => ({
        value: v.page || contentVersionValue(v),
        label: v.title,
        description: v.description,
        icon: iconNode(v.icon),
        href: (v.page || "").startsWith("/") ? v.page! : `/${v.page}`,
    }))

    return <ContextDropdown
        label={control.label ?? current.title}
        icon={iconNode(control.icon ?? current.icon)}
        value={current.page || contentVersionValue(current)}
        items={items}
    />
}

// ── custom ──────────────────────────────────────────────────────────────────

function $Custom({ control }: { control: Extract<ResolvedContextControl, { type: "custom" }> }) {
    const components = useComponents()
    const spec = control.component
    const name = typeof spec === "string" ? spec : (spec as ComponentPageImport).import
    const props = typeof spec === "string" ? {} : ((spec as ComponentPageImport).props || {})

    const Comp = components?.[name] as React.ComponentType<Record<string, unknown>> | undefined
    if (!Comp) {
        console.warn(`[xyd] context-control custom component not found: ${name}`)
        return null
    }
    return <Comp {...props} />
}
