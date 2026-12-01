import { describe, it, expect } from "vitest";

import type { MetadataMap, Settings } from "@xyd-js/core";

import { mapSettingsToProps, safePageLink } from "../packages/hydration/mapSettingsToProps";

describe("safePageLink", () => {
    it("links the root page to the site's root", () => {
        expect(safePageLink("index")).toBe("/");
        expect(safePageLink("/index")).toBe("/");
    });

    it("links any other page to its path", () => {
        expect(safePageLink("guides/intro")).toBe("/guides/intro");
        expect(safePageLink("/guides/intro")).toBe("/guides/intro");
        expect(safePageLink("guides/index")).toBe("/guides/index");
    });
});

describe("a sidebar that lists the root page", () => {
    const settings = {
        navigation: {
            sidebar: [
                {
                    group: "Get started",
                    pages: [{ page: "index", title: "Introduction" }, "guides/auth"],
                },
            ],
        },
    } as Settings;
    const frontmatters: MetadataMap = {
        index: { title: "Acme API" },
        "guides/auth": { title: "Authentication" },
    } as MetadataMap;

    it("links its row to the site's root, under the entry's own title", async () => {
        const { groups } = await mapSettingsToProps(settings, { index: "index.md", "guides/auth": "guides/auth.md" }, "index", frontmatters);
        const rows = groups[0].items || [];
        expect(rows.map((row) => [row.title, row.href])).toEqual([
            ["Introduction", "/"],
            ["Authentication", "/guides/auth"],
        ]);
    });

    it("gives the next page's previous link the site's root", async () => {
        const { navlinks } = await mapSettingsToProps(settings, { index: "index.md", "guides/auth": "guides/auth.md" }, "guides/auth", frontmatters);
        expect(navlinks?.prev?.href).toBe("/");
    });
});
