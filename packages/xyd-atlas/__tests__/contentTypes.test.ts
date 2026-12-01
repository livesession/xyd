import { describe, expect, it } from "vitest";

import { contentTypesMin, contentTypesShown } from "../src/components/Atlas/contentTypes";

describe("atlas.contentTypes", () => {
    it("shows every content-type switch by default", () => {
        expect(contentTypesShown(1)).toBe(true);
        expect(contentTypesShown(3, {})).toBe(true);
        expect(contentTypesMin(undefined)).toBeUndefined();
    });

    it("hides a switch with fewer content types than min", () => {
        expect(contentTypesShown(1, { min: 2 })).toBe(false);
        expect(contentTypesShown(2, { min: 2 })).toBe(true);
        expect(contentTypesMin({ min: 2 })).toBe(2);
    });

    it("false hides every switch", () => {
        expect(contentTypesShown(1, false)).toBe(false);
        expect(contentTypesShown(5, false)).toBe(false);
        expect(contentTypesMin(false)).toBe(Number.POSITIVE_INFINITY);
    });

    it("a min below one counts as one", () => {
        expect(contentTypesShown(1, { min: 0 })).toBe(true);
        expect(contentTypesShown(1, { min: -3 })).toBe(true);
    });
});
