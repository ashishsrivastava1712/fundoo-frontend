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
    assignLabelToNote,
    createLabel,
    deleteLabel,
    getAllLabels,
    removeLabelFromNote,
    updateLabel
} from "./labelService";

describe("labelService", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("createLabel posts to /api/labels", async () => {
        apiMocks.post.mockResolvedValue({ data: { id: 1, name: "Work" } });

        const result = await createLabel({ name: "Work" });

        expect(apiMocks.post).toHaveBeenCalledWith("/api/labels", { name: "Work" });
        expect(result).toEqual({ id: 1, name: "Work" });
    });

    it("updateLabel sends PUT to /api/labels/:id", async () => {
        apiMocks.put.mockResolvedValue({ data: { id: 1, name: "Office" } });

        const result = await updateLabel(1, { name: "Office" });

        expect(apiMocks.put).toHaveBeenCalledWith("/api/labels/1", { name: "Office" });
        expect(result).toEqual({ id: 1, name: "Office" });
    });

    it("getAllLabels fetches GET /api/labels", async () => {
        apiMocks.get.mockResolvedValue({ data: [{ id: 1, name: "Work" }] });

        const result = await getAllLabels();

        expect(apiMocks.get).toHaveBeenCalledWith("/api/labels");
        expect(result).toEqual([{ id: 1, name: "Work" }]);
    });

    it("deleteLabel sends DELETE to /api/labels/:id", async () => {
        apiMocks.delete.mockResolvedValue({ data: { message: "Deleted" } });

        const result = await deleteLabel(5);

        expect(apiMocks.delete).toHaveBeenCalledWith("/api/labels/5");
        expect(result).toEqual({ message: "Deleted" });
    });

    it("assignLabelToNote posts to /api/labels/:labelId/notes/:noteId", async () => {
        apiMocks.post.mockResolvedValue({ data: { message: "Assigned" } });

        const result = await assignLabelToNote(2, 9);

        expect(apiMocks.post).toHaveBeenCalledWith("/api/labels/2/notes/9");
        expect(result).toEqual({ message: "Assigned" });
    });

    it("removeLabelFromNote sends DELETE to /api/labels/:labelId/notes/:noteId", async () => {
        apiMocks.delete.mockResolvedValue({ data: { message: "Removed" } });

        const result = await removeLabelFromNote(2, 9);

        expect(apiMocks.delete).toHaveBeenCalledWith("/api/labels/2/notes/9");
        expect(result).toEqual({ message: "Removed" });
    });
});
