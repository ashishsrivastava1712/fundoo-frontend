import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import NoteCard from "./NoteCard";

function makeFutureInput(days = 2) {
    const date = new Date(Date.now() + days * 86400000);
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 16);
}

function makePastInput(days = 2) {
    const date = new Date(Date.now() - days * 86400000);
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 16);
}

function renderCard(noteOverrides = {}, propOverrides = {}) {
    const note = {
        id: 1,
        title: "Sprint Notes",
        description: "Review backlog items",
        color: "#fff8b8",
        pinned: false,
        archived: false,
        trashed: false,
        labels: [{ id: 10, name: "Work" }],
        ...noteOverrides
    };

    const props = {
        note,
        labels: [
            { id: 10, name: "Work" },
            { id: 11, name: "Personal" }
        ],
        onPin: vi.fn(),
        onArchive: vi.fn(),
        onTrash: vi.fn(),
        onUpdate: vi.fn().mockResolvedValue(true),
        onDelete: vi.fn(),
        onSetReminder: vi.fn(),
        onAssignLabel: vi.fn(),
        onRemoveLabel: vi.fn(),
        onNotify: vi.fn(),
        ...propOverrides
    };

    return {
        ...props,
        ...render(<NoteCard {...props} />)
    };
}

describe("NoteCard", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it("renders note title, description, labels, colour, and reminder badge", () => {
        const futureIso = new Date(Date.now() + 86400000).toISOString();
        const { container } = renderCard({ pinned: true, reminderTime: futureIso });

        expect(screen.getByText("Sprint Notes")).toBeInTheDocument();
        expect(screen.getByText("Review backlog items")).toBeInTheDocument();
        expect(screen.getByText("Work")).toBeInTheDocument();
        expect(screen.getByTitle("Pinned note")).toBeInTheDocument();
        expect(container.querySelector("article.note-card")).toHaveClass("pinned");
        expect(container.querySelector(".status-badge.reminder")).toBeInTheDocument();
    });

    it("triggers pin, archive, and trash actions for active notes", async () => {
        const user = userEvent.setup();
        const { onPin, onArchive, onTrash } = renderCard();

        await user.click(screen.getByRole("button", { name: /Pin/ }));
        expect(onPin).toHaveBeenCalledWith(1);

        await user.click(screen.getByRole("button", { name: /Archive/ }));
        expect(onArchive).toHaveBeenCalledWith(1);

        await user.click(screen.getByRole("button", { name: /Trash/ }));
        expect(onTrash).toHaveBeenCalledWith(1);
    });

    it("enters edit mode, validates non-empty title, updates colour/fields and saves", async () => {
        const user = userEvent.setup();
        const { onUpdate, onNotify } = renderCard();

        await user.click(screen.getByRole("button", { name: /Edit/ }));

        const titleInput = screen.getByLabelText("Edit note title");
        const descInput = screen.getByLabelText("Edit note description");

        await user.clear(titleInput);
        await user.click(screen.getByRole("button", { name: "Save" }));
        expect(onNotify).toHaveBeenCalledWith("Title cannot be empty.", "error");
        expect(onUpdate).not.toHaveBeenCalled();

        await user.type(titleInput, "Updated Sprint Notes");
        await user.clear(descInput);
        await user.type(descInput, "Updated description");
        await user.click(screen.getByRole("radio", { name: "Green" }));
        await user.click(screen.getByRole("button", { name: "Save" }));

        expect(onUpdate).toHaveBeenCalledWith(1, {
            title: "Updated Sprint Notes",
            description: "Updated description",
            color: "#d4f4dd"
        });
        expect(screen.queryByLabelText("Edit note title")).not.toBeInTheDocument();
    });

    it("cancels editing without calling onUpdate", async () => {
        const user = userEvent.setup();
        const { onUpdate } = renderCard();

        await user.click(screen.getByRole("button", { name: /Edit/ }));
        await user.click(screen.getByRole("button", { name: "Cancel" }));

        expect(onUpdate).not.toHaveBeenCalled();
        expect(screen.getByText("Sprint Notes")).toBeInTheDocument();
    });

    it("assigns and removes labels via checkboxes and chip remove button", async () => {
        const user = userEvent.setup();
        const { onAssignLabel, onRemoveLabel } = renderCard();

        await user.click(screen.getByRole("button", { name: "Remove Work" }));
        expect(onRemoveLabel).toHaveBeenCalledWith(10, 1);

        await user.click(screen.getByRole("button", { name: /Labels/ }));
        const personalCheckbox = screen.getByLabelText("Personal");
        const workCheckbox = screen.getByLabelText("Work");

        expect(workCheckbox).toBeChecked();
        expect(personalCheckbox).not.toBeChecked();

        await user.click(personalCheckbox);
        expect(onAssignLabel).toHaveBeenCalledWith(11, 1);

        await user.click(workCheckbox);
        expect(onRemoveLabel).toHaveBeenCalledWith(10, 1);
    });

    it("shows empty label picker message when user has no labels", async () => {
        const user = userEvent.setup();
        renderCard({ labels: [] }, { labels: [] });

        await user.click(screen.getByRole("button", { name: /Labels/ }));
        expect(
            screen.getByText("Create a label from the sidebar first.")
        ).toBeInTheDocument();
    });

    it("validates past reminder time and submits a valid future reminder", async () => {
        const user = userEvent.setup();
        const { onSetReminder, onNotify } = renderCard();

        await user.click(screen.getByRole("button", { name: /Remind/ }));

        const input = screen.getByLabelText("Reminder date and time");
        const setBtn = screen.getByRole("button", { name: "Set" });
        expect(setBtn).toBeDisabled();

        fireEvent.change(input, { target: { value: makePastInput(1) } });
        await user.click(setBtn);
        expect(onNotify).toHaveBeenCalledWith(
            "Please select a future date and time.",
            "error"
        );
        expect(onSetReminder).not.toHaveBeenCalled();

        const futureVal = makeFutureInput(3);
        fireEvent.change(input, { target: { value: futureVal } });
        await user.click(setBtn);
        expect(onSetReminder).toHaveBeenCalledWith(1, futureVal);
        expect(screen.queryByLabelText("Reminder date and time")).not.toBeInTheDocument();
    });

    it("renders restore and delete forever controls for trashed notes", async () => {
        const user = userEvent.setup();
        const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
        const { onTrash, onDelete } = renderCard({ trashed: true });

        expect(screen.getByText("In trash")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: /Edit/ })).not.toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: /Restore/ }));
        expect(onTrash).toHaveBeenCalledWith(1);

        await user.click(screen.getByRole("button", { name: /Delete forever/ }));
        expect(confirmSpy).toHaveBeenCalledTimes(1);
        expect(onDelete).toHaveBeenCalledWith(1);
    });

    it("does not permanently delete a trashed note when confirm is cancelled", async () => {
        const user = userEvent.setup();
        vi.spyOn(window, "confirm").mockReturnValue(false);
        const { onDelete } = renderCard({ trashed: true });

        await user.click(screen.getByRole("button", { name: /Delete forever/ }));
        expect(onDelete).not.toHaveBeenCalled();
    });
});
