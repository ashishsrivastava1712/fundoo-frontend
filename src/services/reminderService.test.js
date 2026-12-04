import { beforeEach, describe, expect, it, vi } from "vitest";

const apiMocks = vi.hoisted(() => ({
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn()
}));

vi.mock("../utils/apiClient", () => ({
    default: apiMocks
}));

import {
    createReminder,
    deleteReminder,
    getAllReminders,
    updateReminder
} from "./reminderService";

describe("reminderService", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("createReminder posts reminder data to /api/reminders", async () => {
        const payload = { noteId: 7, reminderTime: "2027-01-01T10:00" };
        apiMocks.post.mockResolvedValue({ data: { id: 1, ...payload } });

        const result = await createReminder(payload);

        expect(apiMocks.post).toHaveBeenCalledWith("/api/reminders", payload);
        expect(result).toEqual({ id: 1, ...payload });
    });

    it("getAllReminders fetches GET /api/reminders", async () => {
        apiMocks.get.mockResolvedValue({ data: [{ id: 1, noteId: 7 }] });

        const result = await getAllReminders();

        expect(apiMocks.get).toHaveBeenCalledWith("/api/reminders");
        expect(result).toEqual([{ id: 1, noteId: 7 }]);
    });

    it("updateReminder sends PUT to /api/reminders/:id", async () => {
        const payload = { reminderTime: "2027-02-01T09:00" };
        apiMocks.put.mockResolvedValue({ data: { id: 4, ...payload } });

        const result = await updateReminder(4, payload);

        expect(apiMocks.put).toHaveBeenCalledWith("/api/reminders/4", payload);
        expect(result).toEqual({ id: 4, ...payload });
    });

    it("deleteReminder sends DELETE to /api/reminders/:id", async () => {
        apiMocks.delete.mockResolvedValue({ data: { message: "Deleted" } });

        const result = await deleteReminder(4);

        expect(apiMocks.delete).toHaveBeenCalledWith("/api/reminders/4");
        expect(result).toEqual({ message: "Deleted" });
    });
});
