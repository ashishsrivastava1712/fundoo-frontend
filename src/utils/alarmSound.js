/*
 * File Name   : alarmSound.js
 * Description : Generates an audible alarm sound and speech synthesis alert using browser Web Audio API.
 * Author      : Ashish Srivastava
 * Date        : 27/11/2026
 */

export function playAlarmSound() {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();

        // Play 3 melodic chime beeps
        const playBeep = (freq, startTime, duration) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = "sine";
            osc.frequency.setValueAtTime(freq, ctx.currentTime + startTime);

            gain.gain.setValueAtTime(0.3, ctx.currentTime + startTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startTime + duration);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(ctx.currentTime + startTime);
            osc.stop(ctx.currentTime + startTime + duration);
        };

        playBeep(587.33, 0.0, 0.25); // D5
        playBeep(739.99, 0.2, 0.25); // F#5
        playBeep(880.00, 0.4, 0.5);  // A5
        playBeep(1174.66, 0.8, 0.7); // D6
    } catch (e) {
        console.warn("Could not play alarm chime:", e);
    }
}

export function speakAlert(text) {
    try {
        if ("speechSynthesis" in window) {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.rate = 1.0;
            utterance.pitch = 1.1;
            utterance.volume = 1.0;
            window.speechSynthesis.speak(utterance);
        }
    } catch (e) {
        console.warn("Speech synthesis unavailable:", e);
    }
}
