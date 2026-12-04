import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
    getAllReminders: vi.fn(),
    getAllNotes: vi.fn(),
    playAlarmSound: vi.fn(),
    speakAlert: vi.fn()
}));

vi.mock("../services/reminderService", () => ({
    getAllReminders: mocks.getAllReminders
}));

vi.mock("../services/noteService", () => ({
    getAllNotes: mocks.getAllNotes
}));

vi.mock("../utils/alarmSound", () => ({
    playAlarmSound: mocks.playAlarmSound,
    speakAlert: mocks.speakAlert
}));

import { useReminderAlarm } from "./useReminderAlarm";

describe("useReminderAlarm hook", () => {
    const originalNotification = window.Notification;
    const originalSpeechSynthesis = window.speechSynthesis;

    beforeEach(() => {
        vi.clearAllMocks();
        mocks.getAllReminders.mockResolvedValue([]);
        mocks.getAllNotes.mockResolvedValue([]);
        delete window.Notification;
        delete window.speechSynthesis;
    });

    afterEach(() => {
        vi.useRealTimers();
        if (originalNotification === undefined) {
            delete window.Notification;
        } else {
            window.Notification = originalNotification;
        }
        if (originalSpeechSynthesis === undefined) {
            delete window.speechSynthesis;
        } else {
            Object.defineProperty(window, "speechSynthesis", {
                configurable: true,
                writable: true,
                value: originalSpeechSynthesis
            });
        }
    });

    it("triggers an active alarm, plays sound and speaks alert when a reminder is due", async () => {
        const dueTime = new Date(Date.now() - 60000).toISOString();
        mocks.getAllReminders.mockResolvedValue([
            { id: 1, noteId: 10, reminderTime: dueTime }
        ]);
        mocks.getAllNotes.mockResolvedValue([
            { id: 10, title: "Team Standup", description: "Daily sync" }
        ]);

        const notificationSpy = vi.fn();
        class FakeNotification {
            constructor(title, options) {
                notificationSpy(title, options);
            }
            static permission = "granted";
            static requestPermission = vi.fn().mockResolvedValue("granted");
        }
        window.Notification = FakeNotification;

        const { result } = renderHook(() => useReminderAlarm());

        await waitFor(() => {
            expect(result.current.activeAlarm).not.toBeNull();
        });

        expect(result.current.activeAlarm).toMatchObject({
            id: 1,
            noteId: 10,
            title: "Team Standup",
            description: "Daily sync"
        });
        expect(mocks.playAlarmSound).toHaveBeenCalledTimes(1);
        expect(mocks.speakAlert).toHaveBeenCalledWith("Reminder alert for: Team Standup");
        expect(notificationSpy).toHaveBeenCalledWith("⏰ Reminder: Team Standup", {
            body: "Daily sync",
            icon: "/favicon.ico"
        });
    });

    it("falls back to default title when the matching note is missing", async () => {
        const dueTime = new Date(Date.now() - 5000).toISOString();
        mocks.getAllReminders.mockResolvedValue([
            { id: 2, noteId: 99, reminderTime: dueTime }
        ]);
        mocks.getAllNotes.mockResolvedValue([]);

        const { result } = renderHook(() => useReminderAlarm());

        await waitFor(() => {
            expect(result.current.activeAlarm).not.toBeNull();
        });

        expect(result.current.activeAlarm.title).toBe("Fundoo Note");
        expect(result.current.activeAlarm.description).toBe("");
        expect(mocks.speakAlert).toHaveBeenCalledWith("Reminder alert for: Fundoo Note");
    });

    it("ignores future reminders and reminders older than 2 hours", async () => {
        const futureTime = new Date(Date.now() + 600000).toISOString();
        const staleTime = new Date(Date.now() - 3 * 3600000).toISOString();
        mocks.getAllReminders.mockResolvedValue([
            { id: 3, noteId: 1, reminderTime: futureTime },
            { id: 4, noteId: 2, reminderTime: staleTime }
        ]);

        const { result } = renderHook(() => useReminderAlarm());

        await waitFor(() => {
            expect(mocks.getAllReminders).toHaveBeenCalledTimes(1);
        });

        expect(result.current.activeAlarm).toBeNull();
        expect(mocks.playAlarmSound).not.toHaveBeenCalled();
    });

    it("dismisses the active alarm and cancels speechSynthesis", async () => {
        const cancel = vi.fn();
        Object.defineProperty(window, "speechSynthesis", {
            configurable: true,
            writable: true,
            value: { cancel }
        });

        const dueTime = new Date(Date.now() - 10000).toISOString();
        mocks.getAllReminders.mockResolvedValue([
            { id: 5, noteId: 11, reminderTime: dueTime }
        ]);
        mocks.getAllNotes.mockResolvedValue([
            { id: 11, title: "Call Dentist", description: "" }
        ]);

        const { result } = renderHook(() => useReminderAlarm());

        await waitFor(() => {
            expect(result.current.activeAlarm).not.toBeNull();
        });

        act(() => {
            result.current.dismissAlarm();
        });

        expect(result.current.activeAlarm).toBeNull();
        expect(cancel).toHaveBeenCalledTimes(1);
    });

    it("polls every 10 seconds and does not re-trigger an already triggered reminder", async () => {
        vi.useFakeTimers();
        const dueTime = new Date(Date.now() - 1000).toISOString();
        mocks.getAllReminders.mockResolvedValue([
            { id: 7, noteId: 20, reminderTime: dueTime }
        ]);
        mocks.getAllNotes.mockResolvedValue([
            { id: 20, title: "Standup", description: "" }
        ]);

        const { result, unmount } = renderHook(() => useReminderAlarm());

        await act(async () => {
            await Promise.resolve();
            await Promise.resolve();
        });

        expect(result.current.activeAlarm?.id).toBe(7);
        expect(mocks.playAlarmSound).toHaveBeenCalledTimes(1);

        await act(async () => {
            await vi.advanceTimersByTimeAsync(10000);
        });

        expect(mocks.getAllReminders).toHaveBeenCalledTimes(2);
        expect(mocks.playAlarmSound).toHaveBeenCalledTimes(1);

        unmount();
    });

    it("requests notification permission when permission is default", () => {
        const requestPermission = vi.fn().mockResolvedValue("granted");
        window.Notification = {
            permission: "default",
            requestPermission
        };

        renderHook(() => useReminderAlarm());

        expect(requestPermission).toHaveBeenCalledTimes(1);
    });
});
