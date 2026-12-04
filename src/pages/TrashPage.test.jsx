import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Outlet, Route, Routes } from "react-router-dom";

const mocks = vi.hoisted(() => ({
    getAllNotes: vi.fn(),
    togglePin: vi.fn(),
    toggleArchive: vi.fn(),
    toggleTrash: vi.fn(),
    deleteNotePermanently: vi.fn(),
    createReminder: vi.fn(),
    assignLabelToNote: vi.fn(),
    removeLabelFromNote: vi.fn()
}));

vi.mock("../services/noteService", () => ({
    getAllNotes: mocks.getAllNotes,
    togglePin: mocks.togglePin,
    toggleArchive: mocks.toggleArchive,
    toggleTrash: mocks.toggleTrash,
    deleteNotePermanently: mocks.deleteNotePermanently
}));

vi.mock("../services/reminderService", () => ({
    createReminder: mocks.createReminder
}));

vi.mock("../services/labelService", () => ({
    assignLabelToNote: mocks.assignLabelToNote,
    removeLabelFromNote: mocks.removeLabelFromNote
}));

import TrashPage from "./TrashPage";

function renderTrash(contextOverrides = {}) {
    const notify = vi.fn();
    const context = {
        labels: [],
        searchQuery: "",
        notify,
        ...contextOverrides
    };

    return {
        notify: context.notify,
        ...render(
            <MemoryRouter initialEntries={["/trash"]}>
                <Routes>
                    <Route element={<Outlet context={context} />}>
                        <Route path="/trash" element={<TrashPage />} />
                    </Route>
                </Routes>
            </MemoryRouter>
        )
    };
}

describe("TrashPage", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.restoreAllMocks();
        mocks.toggleTrash.mockResolvedValue({});
        mocks.deleteNotePermanently.mockResolvedValue({});
    });

    it("renders only trashed notes and shows empty state when none match", async () => {
        mocks.getAllNotes.mockResolvedValue([
            { id: 1, title: "Draft Note", description: "Keep", trashed: false },
            { id: 2, title: "Deleted Draft", description: "Discard", trashed: true }
        ]);

        const { unmount } = renderTrash();

        expect(await screen.findByText("Deleted Draft")).toBeInTheDocument();
        expect(screen.queryByText("Draft Note")).not.toBeInTheDocument();
        expect(screen.getByText("1 note")).toBeInTheDocument();

        unmount();

        renderTrash({ searchQuery: "xyz" });
        expect(await screen.findByText("Trash is empty")).toBeInTheDocument();
    });

    it("restores a trashed note and permanently deletes a trashed note after confirmation", async () => {
        mocks.getAllNotes.mockResolvedValue([
            { id: 9, title: "Old Task", description: "Removed", trashed: true }
        ]);
        vi.spyOn(window, "confirm").mockReturnValue(true);

        const user = userEvent.setup();
        const { notify } = renderTrash();

        await screen.findByText("Old Task");

        await user.click(screen.getByRole("button", { name: /Restore/ }));
        await waitFor(() => {
            expect(mocks.toggleTrash).toHaveBeenCalledWith(9);
            expect(notify).toHaveBeenCalledWith("Note restored from trash.");
        });

        await user.click(screen.getByRole("button", { name: /Delete forever/ }));
        await waitFor(() => {
            expect(mocks.deleteNotePermanently).toHaveBeenCalledWith(9);
            expect(notify).toHaveBeenCalledWith("Note deleted permanently.");
        });
    });

    it("notifies with error when permanent delete fails", async () => {
        mocks.getAllNotes.mockResolvedValue([
            { id: 9, title: "Old Task", description: "Removed", trashed: true }
        ]);
        mocks.deleteNotePermanently.mockRejectedValueOnce({
            response: { data: { message: "Delete failed" } }
        });
        vi.spyOn(window, "confirm").mockReturnValue(true);

        const user = userEvent.setup();
        const { notify } = renderTrash();

        await screen.findByText("Old Task");
        await user.click(screen.getByRole("button", { name: /Delete forever/ }));

        await waitFor(() => {
            expect(notify).toHaveBeenCalledWith("Delete failed", "error");
        });
    });
});
