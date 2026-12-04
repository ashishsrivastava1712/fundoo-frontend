import { describe, expect, it } from "vitest";
import { NOTE_COLORS } from "./noteColors";

describe("NOTE_COLORS", () => {
    it("exports the expected 7 colour palette entries", () => {
        expect(NOTE_COLORS).toHaveLength(7);
        expect(NOTE_COLORS.map((c) => c.name)).toEqual([
            "Default",
            "Yellow",
            "Red",
            "Orange",
            "Green",
            "Blue",
            "Purple"
        ]);
    });

    it("uses an empty string for Default and valid hex codes for all other colours", () => {
        expect(NOTE_COLORS[0]).toEqual({ value: "", name: "Default" });

        const hexRegex = /^#[0-9a-f]{6}$/i;
        for (const color of NOTE_COLORS.slice(1)) {
            expect(color.value).toMatch(hexRegex);
        }
    });

    it("has unique values and unique names", () => {
        const names = new Set(NOTE_COLORS.map((c) => c.name));
        const values = new Set(NOTE_COLORS.map((c) => c.value));

        expect(names.size).toBe(NOTE_COLORS.length);
        expect(values.size).toBe(NOTE_COLORS.length);
    });
});
