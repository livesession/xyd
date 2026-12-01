import { describe, expect, it } from "vitest";

import type { HeadConfig } from "@xyd-js/core";

import { mergeHeadEntries } from "../src/headEntries";

describe("mergeHeadEntries", () => {
    const font: HeadConfig = ["link", { rel: "stylesheet", href: "https://fonts.example.com/a.css" }];
    const style: HeadConfig = ["style", { "data-site": "true" }, ":root { --a: 1 }"];
    const plugin: HeadConfig = ["script", { src: "/plugin.js" }];

    it("lists each entry once: the plugins' settings already carry the site's own", () => {
        expect(mergeHeadEntries([font, style, plugin], [font, style])).toEqual([font, style, plugin]);
    });

    it("keeps the order, and entries that differ in any attribute or content", () => {
        const otherFont: HeadConfig = ["link", { rel: "stylesheet", href: "https://fonts.example.com/b.css" }];
        const otherStyle: HeadConfig = ["style", { "data-site": "true" }, ":root { --a: 2 }"];
        expect(mergeHeadEntries([font], [otherFont, otherStyle, style])).toEqual([font, otherFont, otherStyle, style]);
    });

    it("takes missing lists as empty", () => {
        expect(mergeHeadEntries(undefined, [font])).toEqual([font]);
        expect(mergeHeadEntries([plugin], undefined)).toEqual([plugin]);
        expect(mergeHeadEntries(undefined, undefined)).toEqual([]);
    });
});
