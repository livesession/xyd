import { describe, expect, it } from "vitest";

import { methodGlyph, sidebarMethod } from "../packages/xyd-plugin/method";

describe("sidebarMethod", () => {
    it("reads the method of an operation page, upper-cased", () => {
        expect(sidebarMethod({ openapi: "~/openapi.yaml#GET /widgets" })).toBe("GET");
        expect(sidebarMethod({ openapi: "./openapi.yaml#post /widgets" })).toBe("POST");
        expect(sidebarMethod({ openapi: "DELETE /widgets/{id}" })).toBe("DELETE");
    });

    it("is empty for an object page, a source with no operation and any other page", () => {
        expect(sidebarMethod({ openapi: "~/openapi.yaml#components/schemas/Widget" })).toBe("");
        expect(sidebarMethod({ openapi: "~/openapi.yaml" })).toBe("");
        expect(sidebarMethod({ title: "Guide" })).toBe("");
        expect(sidebarMethod(undefined)).toBe("");
    });
});

describe("methodGlyph", () => {
    it("draws a read, a write, a delete or any other method", () => {
        expect(["GET", "HEAD", "OPTIONS"].map(methodGlyph)).toEqual(["read", "read", "read"]);
        expect(["POST", "PUT", "PATCH"].map(methodGlyph)).toEqual(["write", "write", "write"]);
        expect(methodGlyph("DELETE")).toBe("delete");
        expect(methodGlyph("delete")).toBe("delete");
        expect(methodGlyph("QUERY")).toBe("other");
    });
});
