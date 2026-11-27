import { useEffect, useRef, useState, useCallback } from "react";
import { getAllReminders } from "../services/reminderService";
import { getAllNotes } from "../services/noteService";
import { playAlarmSound, speakAlert } from "../utils/alarmSound";

/*
 * Hook Name   : useReminderAlarm
 * Description : Polls and monitors active reminders, triggers sound and visual alert when alarm time arrives.
 * Author      : Ashish Srivastava
 * Date        : 27/11/2026
 */

export function useReminderAlarm() {
    const [activeAlarm, setActiveAlarm] = useState(null);
    const triggeredIdsRef = useRef(new Set());

    const dismissAlarm = useCallback(() => {
        setActiveAlarm(null);
        if ("speechSynthesis" in window) {
            window.speechSynthesis.cancel();
        }
    }, []);

    useEffect(() => {
        let isMounted = true;

        const checkReminders = async () => {
            try {
                const [reminders, notes] = await Promise.all([
                    getAllReminders().catch(() => []),
                    getAllNotes().catch(() => [])
                ]);

                if (!isMounted || !Array.isArray(reminders) || reminders.length === 0) {
                    return;
                }

                const now = Date.now();
                const notesMap = new Map((Array.isArray(notes) ? notes : []).map(n => [n.id, n]));

                for (const rem of reminders) {
                    if (!rem || !rem.reminderTime) continue;

                    const reminderMs = new Date(rem.reminderTime).getTime();
                    // If reminder time has passed or within the current minute window (and within past 2 hours), and hasn't triggered yet
                    const diffMs = now - reminderMs;
                    if (diffMs >= 0 && diffMs <= 7200000 && !triggeredIdsRef.current.has(rem.id)) {
                        triggeredIdsRef.current.add(rem.id);

                        const note = notesMap.get(rem.noteId);
                        const noteTitle = note?.title || "Fundoo Note";
                        const noteDescription = note?.description || "";

                        // Play audio chime and speak
                        playAlarmSound();
                        speakAlert(`Reminder alert for: ${noteTitle}`);

                        // Also trigger native desktop notification if permitted
                        if ("Notification" in window && Notification.permission === "granted") {
                            new Notification(`⏰ Reminder: ${noteTitle}`, {
                                body: noteDescription || "Time for your scheduled note reminder!",
                                icon: "/favicon.ico"
                            });
                        }

                        setActiveAlarm({
                            id: rem.id,
                            noteId: rem.noteId,
                            title: noteTitle,
                            description: noteDescription,
                            time: new Date(rem.reminderTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                        });
                        break;
                    }
                }
            } catch (err) {
                // Silently ignore transient errors
            }
        };

        // Check immediately on mount, then poll every 10 seconds
        checkReminders();
        const intervalId = setInterval(checkReminders, 10000);

        // Request notification permission if not yet requested
        if ("Notification" in window && Notification.permission === "default") {
            Notification.requestPermission().catch(() => {});
        }

        return () => {
            isMounted = false;
            clearInterval(intervalId);
        };
    }, []);

    return { activeAlarm, dismissAlarm };
}
