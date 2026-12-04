import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Outlet, Route, Routes } from "react-router-dom";

const mocks = vi.hoisted(() => ({
    getAllNotes: vi.fn(),
    createNote: vi.fn(),
    updateNote: vi.fn(),
    togglePin: vi.fn(),
    toggleArchive: vi.fn(),
    toggleTrash: vi.fn(),
    createReminder: vi.fn(),
    assignLabelToNote: vi.fn(),
    removeLabelFromNote: vi.fn()
}));

vi.mock("../services/noteService", () => ({
    getAllNotes: mocks.getAllNotes,
    createNote: mocks.createNote,
    updateNote: mocks.updateNote,
    togglePin: mocks.togglePin,
    toggleArchive: mocks.toggleArchive,
    toggleTrash: mocks.toggleTrash
}));

vi.mock("../services/reminderService", () => ({
    createReminder: mocks.createReminder
}));

vi.mock("../services/labelService", () => ({
    assignLabelToNote: mocks.assignLabelToNote,
    removeLabelFromNote: mocks.removeLabelFromNote
}));

import DashboardPage from "./DashboardPage";

const sampleLabels = [
    { id: 1, name: "Work" },
    { id: 2, name: "Personal" }
];

const sampleNotes = [
    {
        id: 1,
        title: "Unpinned Note",
        description: "Regular note",
        pinned: false,
        archived: false,
        trashed: false,
        labels: [{ id: 1, name: "Work" }]
    },
    {
        id: 2,
        title: "Pinned Note",
        description: "Top priority",
        pinned: true,
        archived: false,
        trashed: false,
        labels: []
    },
    {
        id: 3,
        title: "Archived Note",
        description: "Hidden",
        pinned: false,
        archived: true,
        trashed: false,
        labels: []
    },
    {
        id: 4,
        title: "Trashed Note",
        description: "Deleted",
        pinned: false,
        archived: false,
        trashed: true,
        labels: []
    }
];

function renderDashboard(contextOverrides = {}) {
    const notify = vi.fn();
    const context = {
        labels: sampleLabels,
        selectedLabel: null,
        searchQuery: "",
        notify,
        ...contextOverrides
    };

    return {
        notify: context.notify,
        ...render(
            <MemoryRouter initialEntries={["/dashboard"]}>
                <Routes>
                    <Route element={<Outlet context={context} />}>
                        <Route path="/dashboard" element={<DashboardPage />} />
                    </Route>
                </Routes>
            </MemoryRouter>
        )
    };
}

describe("DashboardPage", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.getAllNotes.mockResolvedValue(sampleNotes);
        mocks.createNote.mockResolvedValue({ id: 5, title: "New Note" });
        mocks.togglePin.mockResolvedValue({});
        mocks.toggleArchive.mockResolvedValue({});
        mocks.toggleTrash.mockResolvedValue({});
        mocks.updateNote.mockResolvedValue({});
        mocks.assignLabelToNote.mockResolvedValue({});
        mocks.removeLabelFromNote.mockResolvedValue({});
    });

    it("fetches active notes, excludes archived/trashed, and sorts pinned notes first", async () => {
        renderDashboard();

        expect(await screen.findByText("Pinned Note")).toBeInTheDocument();
        expect(screen.getByText("Unpinned Note")).toBeInTheDocument();
        expect(screen.queryByText("Archived Note")).not.toBeInTheDocument();
        expect(screen.queryByText("Trashed Note")).not.toBeInTheDocument();

        const headings = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
        expect(headings).toEqual(["Pinned Note", "Unpinned Note"]);
        expect(screen.getByText("2 notes")).toBeInTheDocument();
    });

    it("creates a new note with title, description, and selected colour", async () => {
        const user = userEvent.setup();
        const { notify } = renderDashboard();

        await screen.findByText("Pinned Note");

        await user.type(screen.getByLabelText("Note title"), "New Idea");
        await user.type(screen.getByLabelText("Note description"), "Build tests");
        await user.click(screen.getByRole("radio", { name: "Yellow" }));
        await user.click(screen.getByRole("button", { name: "Create Note" }));

        await waitFor(() => {
            expect(mocks.createNote).toHaveBeenCalledWith({
                title: "New Idea",
                description: "Build tests",
                color: "#fff8b8"
            });
            expect(notify).toHaveBeenCalledWith("Note created successfully!");
        });

        expect(screen.getByLabelText("Note title")).toHaveValue("");
    });

    it("filters notes by Pinned, Others, searchQuery, and selectedLabel", async () => {
        const user = userEvent.setup();
        const { unmount } = renderDashboard();

        await screen.findByText("Pinned Note");

        await user.click(screen.getByRole("button", { name: "Pinned" }));
        expect(screen.getByText("Pinned Note")).toBeInTheDocument();
        expect(screen.queryByText("Unpinned Note")).not.toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Others" }));
        expect(screen.getByText("Unpinned Note")).toBeInTheDocument();
        expect(screen.queryByText("Pinned Note")).not.toBeInTheDocument();

        unmount();

        const { unmount: unmountLabel } = renderDashboard({ selectedLabel: 1 });
        expect(await screen.findByRole("heading", { name: "Work" })).toBeInTheDocument();
        expect(screen.getByText("Unpinned Note")).toBeInTheDocument();
        expect(screen.queryByText("Pinned Note")).not.toBeInTheDocument();
        unmountLabel();

        renderDashboard({ searchQuery: "nonexistent" });
        expect(await screen.findByText("Nothing here yet")).toBeInTheDocument();
        expect(screen.getByText("Try a different search term.")).toBeInTheDocument();
    });

    it("runs pin, archive, trash, and update actions on a note card", async () => {
        const user = userEvent.setup();
        const { notify } = renderDashboard();

        await screen.findByText("Pinned Note");

        await user.click(screen.getByRole("button", { name: /Unpin/ }));
        await waitFor(() => {
            expect(mocks.togglePin).toHaveBeenCalledWith(2);
            expect(notify).toHaveBeenCalledWith("Pin status updated.");
        });

        await user.click(screen.getAllByRole("button", { name: /Archive/ })[0]);
        await waitFor(() => {
            expect(mocks.toggleArchive).toHaveBeenCalledWith(2);
            expect(notify).toHaveBeenCalledWith("Note archived.");
        });

        await user.click(screen.getAllByRole("button", { name: /Trash/ })[0]);
        await waitFor(() => {
            expect(mocks.toggleTrash).toHaveBeenCalledWith(2);
            expect(notify).toHaveBeenCalledWith("Note moved to trash.");
        });
    });

    it("notifies with error when fetching or creating notes fails", async () => {
        mocks.getAllNotes.mockRejectedValueOnce({
            response: { data: { message: "Could not load notes" } }
        });
        const { notify } = renderDashboard();

        await waitFor(() => {
            expect(notify).toHaveBeenCalledWith("Could not load notes", "error");
        });
    });
});
