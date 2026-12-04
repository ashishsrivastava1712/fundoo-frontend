import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import Navbar from "./Navbar";

function LocationDisplay() {
    const location = useLocation();
    return <div data-testid="current-path">{location.pathname}</div>;
}

function renderNavbar(props = {}, initialRoute = "/dashboard") {
    const defaultProps = {
        labels: [
            { id: 1, name: "Work" },
            { id: 2, name: "Personal" }
        ],
        selectedLabel: null,
        onSelectLabel: vi.fn(),
        onSaveLabel: vi.fn().mockResolvedValue({ success: true }),
        onDeleteLabel: vi.fn(),
        onLogout: vi.fn(),
        open: false,
        onClose: vi.fn()
    };

    const merged = { ...defaultProps, ...props };

    return {
        ...merged,
        ...render(
            <MemoryRouter initialEntries={[initialRoute]}>
                <Navbar {...merged} />
                <LocationDisplay />
            </MemoryRouter>
        )
    };
}

describe("Navbar", () => {
    it("renders brand, navigation links, labels, and applies open class when open", () => {
        const { container } = renderNavbar({ open: true });

        expect(container.querySelector("aside.sidebar")).toHaveClass("open");
        expect(screen.getByText("Fundoo Notes")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /Notes/ })).toHaveClass("active");
        expect(screen.getByRole("button", { name: /Reminders/ })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /Archive/ })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /Trash/ })).toBeInTheDocument();
        expect(screen.getByText("Work")).toBeInTheDocument();
        expect(screen.getByText("Personal")).toBeInTheDocument();
    });

    it("renders empty label hint when labels list is empty", () => {
        renderNavbar({ labels: [] });

        expect(screen.getByText("No labels yet")).toBeInTheDocument();
    });

    it("navigates to selected route, clears selectedLabel, and closes sidebar", async () => {
        const user = userEvent.setup();
        const { onSelectLabel, onClose } = renderNavbar();

        await user.click(screen.getByRole("button", { name: /Archive/ }));

        expect(onSelectLabel).toHaveBeenCalledWith(null);
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(screen.getByTestId("current-path")).toHaveTextContent("/archive");
    });

    it("selects a label, navigates to /dashboard, and closes sidebar", async () => {
        const user = userEvent.setup();
        const { onSelectLabel, onClose } = renderNavbar({}, "/archive");

        await user.click(screen.getByRole("button", { name: /🏷️\s*Work/ }));

        expect(onSelectLabel).toHaveBeenCalledWith(1);
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(screen.getByTestId("current-path")).toHaveTextContent("/dashboard");
    });

    it("creates a new label and closes the form on success", async () => {
        const user = userEvent.setup();
        const { onSaveLabel } = renderNavbar();

        await user.click(screen.getByRole("button", { name: "Create a new label" }));
        expect(screen.getByText("New label")).toBeInTheDocument();

        await user.type(screen.getByPlaceholderText("Label name"), "Ideas");
        await user.click(screen.getByRole("button", { name: "Save" }));

        expect(onSaveLabel).toHaveBeenCalledWith("Ideas", null);
        expect(screen.queryByPlaceholderText("Label name")).not.toBeInTheDocument();
    });

    it("validates blank and duplicate label names before saving", async () => {
        const user = userEvent.setup();
        const { onSaveLabel } = renderNavbar();

        await user.click(screen.getByRole("button", { name: "Create a new label" }));
        await user.type(screen.getByPlaceholderText("Label name"), "   ");
        await user.click(screen.getByRole("button", { name: "Save" }));

        expect(screen.getByRole("alert")).toHaveTextContent("Label name is required.");
        expect(onSaveLabel).not.toHaveBeenCalled();

        await user.clear(screen.getByPlaceholderText("Label name"));
        await user.type(screen.getByPlaceholderText("Label name"), "work");
        await user.click(screen.getByRole("button", { name: "Save" }));

        expect(screen.getByRole("alert")).toHaveTextContent(
            "You already have a label with this name."
        );
        expect(onSaveLabel).not.toHaveBeenCalled();
    });

    it("edits an existing label and supports cancelling the form", async () => {
        const user = userEvent.setup();
        const { onSaveLabel } = renderNavbar();

        await user.click(screen.getByRole("button", { name: "Rename Work" }));
        expect(screen.getByText("Rename label")).toBeInTheDocument();
        expect(screen.getByPlaceholderText("Label name")).toHaveValue("Work");

        await user.click(screen.getByRole("button", { name: "Cancel" }));
        expect(screen.queryByPlaceholderText("Label name")).not.toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Rename Work" }));
        const input = screen.getByPlaceholderText("Label name");
        await user.clear(input);
        await user.type(input, "Office");
        await user.click(screen.getByRole("button", { name: "Update" }));

        expect(onSaveLabel).toHaveBeenCalledWith("Office", 1);
    });

    it("displays error returned by onSaveLabel when saving fails", async () => {
        const user = userEvent.setup();
        const onSaveLabel = vi.fn().mockResolvedValue({
            success: false,
            message: "Server rejected label"
        });
        renderNavbar({ onSaveLabel });

        await user.click(screen.getByRole("button", { name: "Create a new label" }));
        await user.type(screen.getByPlaceholderText("Label name"), "Urgent");
        await user.click(screen.getByRole("button", { name: "Save" }));

        expect(await screen.findByRole("alert")).toHaveTextContent("Server rejected label");
        expect(screen.getByPlaceholderText("Label name")).toBeInTheDocument();
    });

    it("deletes a label and triggers logout", async () => {
        const user = userEvent.setup();
        const { onDeleteLabel, onLogout } = renderNavbar();

        await user.click(screen.getByRole("button", { name: "Delete Personal" }));
        expect(onDeleteLabel).toHaveBeenCalledWith(2);

        await user.click(screen.getByRole("button", { name: /Logout/ }));
        expect(onLogout).toHaveBeenCalledTimes(1);
    });
});
