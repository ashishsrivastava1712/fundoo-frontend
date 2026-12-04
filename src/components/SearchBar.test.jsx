import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SearchBar from "./SearchBar";

describe("SearchBar", () => {
    it("renders search input with placeholder and current value", () => {
        render(<SearchBar searchQuery="groceries" setSearchQuery={vi.fn()} />);

        const input = screen.getByLabelText("Search notes");
        expect(input).toHaveAttribute("placeholder", "Search your notes...");
        expect(input).toHaveValue("groceries");
    });

    it("calls setSearchQuery when the user types", async () => {
        const user = userEvent.setup();
        const setSearchQuery = vi.fn();

        render(<SearchBar searchQuery="" setSearchQuery={setSearchQuery} />);

        await user.type(screen.getByLabelText("Search notes"), "abc");

        expect(setSearchQuery).toHaveBeenCalledTimes(3);
        expect(setSearchQuery).toHaveBeenNthCalledWith(1, "a");
        expect(setSearchQuery).toHaveBeenNthCalledWith(2, "b");
        expect(setSearchQuery).toHaveBeenNthCalledWith(3, "c");
    });
});
