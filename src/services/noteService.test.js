import { beforeEach, describe, expect, it, vi } from "vitest";

const apiMocks = vi.hoisted(() => ({
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn()
}));

vi.mock("../utils/apiClient", () => ({
    default: apiMocks
}));

import {
    createNote,
    deleteNotePermanently,
    getAllNotes,
    toggleArchive,
    togglePin,
    toggleTrash,
    updateNote
} from "./noteService";

describe("noteService", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("getAllNotes fetches GET /api/notes", async () => {
        apiMocks.get.mockResolvedValue({ data: [{ id: 1, title: "Hello" }] });

        const result = await getAllNotes();

        expect(apiMocks.get).toHaveBeenCalledWith("/api/notes");
        expect(result).toEqual([{ id: 1, title: "Hello" }]);
    });

    it("createNote posts payload to /api/notes", async () => {
        const note = { title: "Title", description: "Body", color: "#fff8b8" };
        apiMocks.post.mockResolvedValue({ data: { id: 10, ...note } });

        const result = await createNote(note);

        expect(apiMocks.post).toHaveBeenCalledWith("/api/notes", note);
        expect(result).toEqual({ id: 10, ...note });
    });

    it("updateNote sends PUT to /api/notes/:id", async () => {
        const update = { title: "Updated", description: "New body", color: "" };
        apiMocks.put.mockResolvedValue({ data: { id: 10, ...update } });

        const result = await updateNote(10, update);

        expect(apiMocks.put).toHaveBeenCalledWith("/api/notes/10", update);
        expect(result).toEqual({ id: 10, ...update });
    });

    it("togglePin sends PATCH to /api/notes/:id/pin", async () => {
        apiMocks.patch.mockResolvedValue({ data: { id: 3, pinned: true } });

        const result = await togglePin(3);

        expect(apiMocks.patch).toHaveBeenCalledWith("/api/notes/3/pin");
        expect(result).toEqual({ id: 3, pinned: true });
    });

    it("toggleArchive sends PATCH to /api/notes/:id/archive", async () => {
        apiMocks.patch.mockResolvedValue({ data: { id: 3, archived: true } });

        const result = await toggleArchive(3);

        expect(apiMocks.patch).toHaveBeenCalledWith("/api/notes/3/archive");
        expect(result).toEqual({ id: 3, archived: true });
    });

    it("toggleTrash sends PATCH to /api/notes/:id/trash", async () => {
        apiMocks.patch.mockResolvedValue({ data: { id: 3, trashed: true } });

        const result = await toggleTrash(3);

        expect(apiMocks.patch).toHaveBeenCalledWith("/api/notes/3/trash");
        expect(result).toEqual({ id: 3, trashed: true });
    });

    it("deleteNotePermanently sends DELETE to /api/notes/:id", async () => {
        apiMocks.delete.mockResolvedValue({ data: { message: "Deleted" } });

        const result = await deleteNotePermanently(3);

        expect(apiMocks.delete).toHaveBeenCalledWith("/api/notes/3");
        expect(result).toEqual({ message: "Deleted" });
    });
});
