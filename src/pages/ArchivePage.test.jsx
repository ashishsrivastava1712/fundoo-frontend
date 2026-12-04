import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Outlet, Route, Routes } from "react-router-dom";

const mocks = vi.hoisted(() => ({
    getAllNotes: vi.fn(),
    togglePin: vi.fn(),
    toggleArchive: vi.fn(),
    toggleTrash: vi.fn(),
    updateNote: vi.fn(),
    createReminder: vi.fn(),
    assignLabelToNote: vi.fn(),
    removeLabelFromNote: vi.fn()
}));

vi.mock("../services/noteService", () => ({
    getAllNotes: mocks.getAllNotes,
    togglePin: mocks.togglePin,
    toggleArchive: mocks.toggleArchive,
    toggleTrash: mocks.toggleTrash,
    updateNote: mocks.updateNote
}));

vi.mock("../services/reminderService", () => ({
    createReminder: mocks.createReminder
}));

vi.mock("../services/labelService", () => ({
    assignLabelToNote: mocks.assignLabelToNote,
    removeLabelFromNote: mocks.removeLabelFromNote
}));

import ArchivePage from "./ArchivePage";

function renderArchive(contextOverrides = {}) {
    const notify = vi.fn();
    const context = {
        labels: [{ id: 1, name: "Work" }],
        searchQuery: "",
        notify,
        ...contextOverrides
    };

    return {
        notify: context.notify,
        ...render(
            <MemoryRouter initialEntries={["/archive"]}>
                <Routes>
                    <Route element={<Outlet context={context} />}>
                        <Route path="/archive" element={<ArchivePage />} />
                    </Route>
                </Routes>
            </MemoryRouter>
        )
    };
}

describe("ArchivePage", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.toggleArchive.mockResolvedValue({});
        mocks.toggleTrash.mockResolvedValue({});
        mocks.togglePin.mockResolvedValue({});
        mocks.updateNote.mockResolvedValue({});
    });

    it("renders only archived non-trashed notes and supports search filtering", async () => {
        mocks.getAllNotes.mockResolvedValue([
            { id: 1, title: "Old Receipt", description: "Tax copy", archived: true, trashed: false },
            { id: 2, title: "Active Note", description: "Current", archived: false, trashed: false },
            { id: 3, title: "Archived & Trashed", description: "Gone", archived: true, trashed: true }
        ]);

        const { unmount } = renderArchive();

        expect(await screen.findByText("Old Receipt")).toBeInTheDocument();
        expect(screen.queryByText("Active Note")).not.toBeInTheDocument();
        expect(screen.queryByText("Archived & Trashed")).not.toBeInTheDocument();
        expect(screen.getByText("1 note")).toBeInTheDocument();

        unmount();

        renderArchive({ searchQuery: "unmatched" });
        expect(await screen.findByText("Your archive is empty")).toBeInTheDocument();
    });

    it("unarchives and trashes notes with notifications", async () => {
        mocks.getAllNotes.mockResolvedValue([
            { id: 5, title: "Archived Plan", description: "Q1", archived: true, trashed: false }
        ]);
        const user = userEvent.setup();
        const { notify } = renderArchive();

        await screen.findByText("Archived Plan");

        await user.click(screen.getByRole("button", { name: /Unarchive/ }));
        await waitFor(() => {
            expect(mocks.toggleArchive).toHaveBeenCalledWith(5);
            expect(notify).toHaveBeenCalledWith("Note restored from archive.");
        });

        await user.click(screen.getByRole("button", { name: /Trash/ }));
        await waitFor(() => {
            expect(mocks.toggleTrash).toHaveBeenCalledWith(5);
            expect(notify).toHaveBeenCalledWith("Note moved to trash.");
        });
    });

    it("shows error toast when fetching archived notes fails", async () => {
        mocks.getAllNotes.mockRejectedValueOnce(new Error("Server error"));
        const { notify } = renderArchive();

        await waitFor(() => {
            expect(notify).toHaveBeenCalledWith("Failed to fetch notes.", "error");
        });
    });
});
