import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ColorPicker from "./ColorPicker";
import { NOTE_COLORS } from "../utils/noteColors";

describe("ColorPicker", () => {
    it("renders all note colour swatches inside a radiogroup", () => {
        render(<ColorPicker value="" onChange={vi.fn()} />);

        expect(screen.getByRole("radiogroup", { name: "Note colour" })).toBeInTheDocument();
        const radios = screen.getAllByRole("radio");
        expect(radios).toHaveLength(NOTE_COLORS.length);
    });

    it("marks the selected colour swatch as checked and active", () => {
        render(<ColorPicker value="#fff8b8" onChange={vi.fn()} />);

        const yellow = screen.getByRole("radio", { name: "Yellow" });
        const def = screen.getByRole("radio", { name: "Default" });

        expect(yellow).toHaveAttribute("aria-checked", "true");
        expect(yellow).toHaveClass("active");
        expect(def).toHaveAttribute("aria-checked", "false");
        expect(def).not.toHaveClass("active");
    });

    it("defaults to checking Default when value is omitted", () => {
        render(<ColorPicker onChange={vi.fn()} />);

        expect(screen.getByRole("radio", { name: "Default" })).toHaveAttribute(
            "aria-checked",
            "true"
        );
    });

    it("calls onChange with the chosen colour value when clicked", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        render(<ColorPicker value="" onChange={onChange} />);

        await user.click(screen.getByRole("radio", { name: "Blue" }));
        expect(onChange).toHaveBeenCalledWith("#d6e9ff");

        await user.click(screen.getByRole("radio", { name: "Default" }));
        expect(onChange).toHaveBeenCalledWith("");
    });
});
