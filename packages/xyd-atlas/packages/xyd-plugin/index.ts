import { Settings } from "@xyd-js/core"
import { Plugin } from "@xyd-js/plugins"
import { SurfaceTarget } from "@xyd-js/framework"

import { SidebarItemRight, SidebarMethodIcon } from "./SidebarItem"

export { SidebarItemRight, SidebarMethodIcon } from "./SidebarItem"
export { sidebarMethod, methodGlyph } from "./method"
export type { MethodGlyph } from "./method"

export default function XydAtlasPlugin(): Plugin {
    return function (settings: Settings) {
        // atlas.sidebar.methods: a badge after the title (the default) or an
        // icon before it
        const icon = settings?.atlas?.sidebar?.methods === "icon"

        return {
            name: "atlas-xyd-plugin",
            customComponents: {
                AtlasSidebarMethod: icon
                    ? { component: SidebarMethodIcon, surface: SurfaceTarget.SidebarItemLeft }
                    : { component: SidebarItemRight, surface: SurfaceTarget.SidebarItemRight },
            }
        }
    }
}
