import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { playAlarmSound, speakAlert } from "./alarmSound";

describe("alarmSound utility", () => {
    const originalAudioContext = window.AudioContext;
    const originalWebkitAudioContext = window.webkitAudioContext;
    const originalSpeechSynthesis = window.speechSynthesis;
    const originalUtterance = globalThis.SpeechSynthesisUtterance;

    beforeEach(() => {
        vi.restoreAllMocks();
    });

    afterEach(() => {
        window.AudioContext = originalAudioContext;
        window.webkitAudioContext = originalWebkitAudioContext;
        if (originalSpeechSynthesis === undefined) {
            delete window.speechSynthesis;
        } else {
            Object.defineProperty(window, "speechSynthesis", {
                configurable: true,
                writable: true,
                value: originalSpeechSynthesis
            });
        }
        if (originalUtterance === undefined) {
            delete globalThis.SpeechSynthesisUtterance;
        } else {
            globalThis.SpeechSynthesisUtterance = originalUtterance;
        }
    });

    describe("playAlarmSound", () => {
        it("schedules 4 melodic sine-wave chimes using Web Audio API", () => {
            const oscillators = [];
            const gains = [];
            const destination = { id: "dest" };

            class FakeAudioContext {
                constructor() {
                    this.currentTime = 10;
                    this.destination = destination;
                }
                createOscillator() {
                    const osc = {
                        type: "",
                        frequency: { setValueAtTime: vi.fn() },
                        connect: vi.fn(),
                        start: vi.fn(),
                        stop: vi.fn()
                    };
                    oscillators.push(osc);
                    return osc;
                }
                createGain() {
                    const gain = {
                        gain: {
                            setValueAtTime: vi.fn(),
                            exponentialRampToValueAtTime: vi.fn()
                        },
                        connect: vi.fn()
                    };
                    gains.push(gain);
                    return gain;
                }
            }

            window.AudioContext = FakeAudioContext;
            delete window.webkitAudioContext;

            playAlarmSound();

            expect(oscillators).toHaveLength(4);
            expect(gains).toHaveLength(4);

            const expectedFreqs = [587.33, 739.99, 880.0, 1174.66];
            oscillators.forEach((osc, index) => {
                expect(osc.type).toBe("sine");
                expect(osc.frequency.setValueAtTime).toHaveBeenCalledWith(
                    expectedFreqs[index],
                    expect.any(Number)
                );
                expect(osc.connect).toHaveBeenCalledWith(gains[index]);
                expect(gains[index].connect).toHaveBeenCalledWith(destination);
                expect(osc.start).toHaveBeenCalledTimes(1);
                expect(osc.stop).toHaveBeenCalledTimes(1);
            });
        });

        it("returns silently when neither AudioContext nor webkitAudioContext exists", () => {
            window.AudioContext = undefined;
            window.webkitAudioContext = undefined;
            const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

            expect(() => playAlarmSound()).not.toThrow();
            expect(warnSpy).not.toHaveBeenCalled();
        });

        it("logs a warning if Web Audio API throws an error", () => {
            window.AudioContext = vi.fn(() => {
                throw new Error("Audio blocked");
            });
            const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

            playAlarmSound();

            expect(warnSpy).toHaveBeenCalledWith(
                "Could not play alarm chime:",
                expect.any(Error)
            );
        });
    });

    describe("speakAlert", () => {
        it("cancels existing speech and speaks the alert utterance", () => {
            const cancel = vi.fn();
            const speak = vi.fn();

            Object.defineProperty(window, "speechSynthesis", {
                configurable: true,
                writable: true,
                value: { cancel, speak }
            });

            class FakeUtterance {
                constructor(text) {
                    this.text = text;
                }
            }
            globalThis.SpeechSynthesisUtterance = FakeUtterance;

            speakAlert("Reminder alert for: Standup");

            expect(cancel).toHaveBeenCalledTimes(1);
            expect(speak).toHaveBeenCalledTimes(1);

            const spoken = speak.mock.calls[0][0];
            expect(spoken).toBeInstanceOf(FakeUtterance);
            expect(spoken.text).toBe("Reminder alert for: Standup");
            expect(spoken.rate).toBe(1.0);
            expect(spoken.pitch).toBe(1.1);
            expect(spoken.volume).toBe(1.0);
        });

        it("does nothing when speechSynthesis is unavailable", () => {
            delete window.speechSynthesis;
            const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

            expect(() => speakAlert("Hello")).not.toThrow();
            expect(warnSpy).not.toHaveBeenCalled();
        });

        it("logs a warning when speechSynthesis throws", () => {
            Object.defineProperty(window, "speechSynthesis", {
                configurable: true,
                writable: true,
                value: {
                    cancel: vi.fn(() => {
                        throw new Error("TTS failed");
                    }),
                    speak: vi.fn()
                }
            });
            const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

            speakAlert("Test");

            expect(warnSpy).toHaveBeenCalledWith(
                "Speech synthesis unavailable:",
                expect.any(Error)
            );
        });
    });
});
