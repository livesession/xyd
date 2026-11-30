import React, { useId } from "react";

import { AGENT_ICON_SVGS, type AgentIconName } from "./icons";

export type { AgentIconName };

/** Whether `name` is an agent or assistant with a built-in icon. */
export function isAgentIconName(name: unknown): name is AgentIconName {
    return typeof name === "string" && Object.prototype.hasOwnProperty.call(AGENT_ICON_SVGS, name);
}

export interface AgentIconProps {
    name: AgentIconName;
    /** The icon's width and height in pixels. Default 16. */
    size?: number;
}

/**
 * A built-in icon of a coding agent or AI assistant (Claude, Codex, Cursor,
 * VS Code, …) in its own colors; a one-color mark follows the text color. The
 * SVG's ids are prefixed per instance, so the same icon twice on a page (a
 * menu row and an install tab) never shares a gradient or a mask.
 */
export function AgentIcon({ name, size = 16 }: AgentIconProps) {
    const prefix = `xyd-agent-${name}-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
    const svg = AGENT_ICON_SVGS[name].replace(/__XYD_ID__(\d+)/g, `${prefix}-$1`);

    return <span
        part="agent-icon"
        data-agent={name}
        aria-hidden="true"
        style={{ display: "inline-flex", width: size, height: size, flexShrink: 0 }}
        dangerouslySetInnerHTML={{ __html: svg }}
    />
}
