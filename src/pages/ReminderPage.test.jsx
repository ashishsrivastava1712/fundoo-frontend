import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Outlet, Route, Routes } from "react-router-dom";

const mocks = vi.hoisted(() => ({
    getAllReminders: vi.fn(),
    createReminder: vi.fn(),
    updateReminder: vi.fn(),
    deleteReminder: vi.fn(),
    getAllNotes: vi.fn()
}));

vi.mock("../services/reminderService", () => ({
    getAllReminders: mocks.getAllReminders,
    createReminder: mocks.createReminder,
    updateReminder: mocks.updateReminder,
    deleteReminder: mocks.deleteReminder
}));

vi.mock("../services/noteService", () => ({
    getAllNotes: mocks.getAllNotes
}));

import ReminderPage from "./ReminderPage";

function toLocalInput(ms) {
    const date = new Date(ms);
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 16);
}

function renderReminderPage(contextOverrides = {}) {
    const notify = vi.fn();
    const context = {
        searchQuery: "",
        notify,
        ...contextOverrides
    };

    return {
        notify: context.notify,
        ...render(
            <MemoryRouter initialEntries={["/reminders"]}>
                <Routes>
                    <Route element={<Outlet context={context} />}>
                        <Route path="/reminders" element={<ReminderPage />} />
                    </Route>
                </Routes>
            </MemoryRouter>
        )
    };
}

describe("ReminderPage", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.getAllReminders.mockResolvedValue([]);
        mocks.getAllNotes.mockResolvedValue([]);
    });

    it("renders empty states when there are no reminders and no unscheduled notes", async () => {
        renderReminderPage();

        expect(await screen.findByText("No reminders scheduled")).toBeInTheDocument();
        expect(
            screen.getByText("Every active note already has a reminder.")
        ).toBeInTheDocument();
        expect(screen.getByText("0 reminders")).toBeInTheDocument();
    });

    it("filters unscheduled active notes by searchQuery and excludes archived/trashed notes", async () => {
        mocks.getAllNotes.mockResolvedValue([
            { id: 1, title: "Groceries", description: "Buy milk", archived: false, trashed: false },
            { id: 2, title: "Gym", description: "Leg day", archived: false, trashed: false },
            { id: 3, title: "Old Groceries", description: "Archived", archived: true, trashed: false },
            { id: 4, title: "Deleted Groceries", description: "Trash", archived: false, trashed: true }
        ]);

        renderReminderPage({ searchQuery: "groceries" });

        expect(await screen.findByLabelText("Reminder time for Groceries")).toBeInTheDocument();
        expect(screen.queryByLabelText("Reminder time for Gym")).not.toBeInTheDocument();
        expect(screen.queryByLabelText("Reminder time for Old Groceries")).not.toBeInTheDocument();
        expect(screen.queryByLabelText("Reminder time for Deleted Groceries")).not.toBeInTheDocument();
    });

    it("validates missing and past date/time before calling createReminder", async () => {
        mocks.getAllNotes.mockResolvedValue([
            { id: 1, title: "Demo", description: "Slides", archived: false, trashed: false }
        ]);
        const user = userEvent.setup();
        const { notify } = renderReminderPage();

        const setBtn = await screen.findByRole("button", { name: "Set" });
        await user.click(setBtn);
        expect(notify).toHaveBeenCalledWith("Choose a date and time first.", "error");
        expect(mocks.createReminder).not.toHaveBeenCalled();

        const input = screen.getByLabelText("Reminder time for Demo");
        fireEvent.change(input, { target: { value: toLocalInput(Date.now() - 86400000) } });
        await user.click(setBtn);

        expect(notify).toHaveBeenCalledWith(
            "Please select a future date and time.",
            "error"
        );
        expect(mocks.createReminder).not.toHaveBeenCalled();
    });

    it("allows cancelling an open edit form and reports server errors on update/delete", async () => {
        mocks.getAllReminders.mockResolvedValue([
            {
                id: 1,
                noteId: 10,
                noteTitle: "Standup",
                reminderTime: new Date(Date.now() + 86400000).toISOString()
            }
        ]);
        mocks.updateReminder.mockRejectedValueOnce({
            response: { data: { message: "Update rejected" } }
        });
        mocks.deleteReminder.mockRejectedValueOnce({
            response: { data: { message: "Delete rejected" } }
        });

        const user = userEvent.setup();
        const { notify } = renderReminderPage();

        await screen.findByRole("heading", { name: "Standup" });
        await user.click(screen.getByRole("button", { name: "Edit reminder for Standup" }));

        fireEvent.change(screen.getByLabelText("New reminder time for Standup"), {
            target: { value: toLocalInput(Date.now() + 2 * 86400000) }
        });
        await user.click(screen.getByRole("button", { name: "Update" }));

        expect(await screen.findByRole("alert")).toHaveTextContent("Update rejected");
        expect(notify).toHaveBeenCalledWith("Update rejected", "error");

        await user.click(screen.getByRole("button", { name: "Cancel" }));
        expect(screen.queryByLabelText("New reminder time for Standup")).not.toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Delete reminder for Standup" }));
        await waitFor(() => {
            expect(notify).toHaveBeenCalledWith("Delete rejected", "error");
        });
    });

    it("notifies when initial fetch of notes or reminders fails", async () => {
        mocks.getAllNotes.mockRejectedValueOnce(new Error("Notes error"));
        mocks.getAllReminders.mockRejectedValueOnce(new Error("Reminders error"));

        const { notify } = renderReminderPage();

        await waitFor(() => {
            expect(notify).toHaveBeenCalledWith("Failed to fetch notes.", "error");
            expect(notify).toHaveBeenCalledWith("Failed to fetch reminders.", "error");
        });
    });
});
