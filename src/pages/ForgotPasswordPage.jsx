import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { forgotPassword, resetPassword } from "../services/authService";

/*
 * Component Name : ForgotPasswordPage
 * Description    : Two-step password recovery: request OTP, then reset.
 * Author         : Ashish Srivastava
 * Date           : 27/11/2026
 */

function ForgotPasswordPage() {

    const navigate = useNavigate();

    const [step, setStep] = useState("request");
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleRequest = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError("");
        setMessage("");

        try {
            const response = await forgotPassword(email);
            setMessage(response.message);
            setStep("reset");
        } catch (err) {
            setError(err.response?.data?.message || "Failed to request OTP.");
        } finally {
            setLoading(false);
        }
    };

    const handleReset = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError("");

        try {
            await resetPassword({ email, otp, newPassword });
            navigate("/login", { replace: true });
        } catch (err) {
            const data = err.response?.data;
            const fieldError = data?.validationErrors
                ? Object.values(data.validationErrors)[0]
                : null;
            setError(fieldError || data?.message || "Failed to reset password.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-shell">
            <section className="auth-hero">
                <div className="auth-logo">
                    <span className="auth-logo-mark">✦</span>
                    Fundoo Notes
                </div>
                <div className="auth-hero-copy">
                    <h1>Locked out? No problem.</h1>
                    <p>Verify with a one-time code and choose a new password.</p>
                </div>
            </section>

            <section className="auth-pane">
                <div className="auth-card">
                    <h2>{step === "request" ? "Forgot password" : "Reset password"}</h2>
                    <p className="auth-subtitle">
                        {step === "request"
                            ? "Enter your registered email to receive a 6-digit OTP."
                            : `Enter the OTP generated for ${email}.`}
                    </p>

                    {step === "request" ? (
                        <form onSubmit={handleRequest}>
                            <label className="form-field">
                                <span>Email address</span>
                                <input
                                    className="input"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="you@example.com"
                                    autoComplete="email"
                                    required
                                />
                            </label>
                            <button
                                type="submit"
                                className="btn btn-primary btn-block"
                                disabled={loading}
                            >
                                {loading ? "Sending..." : "Send OTP"}
                            </button>
                        </form>
                    ) : (
                        <form onSubmit={handleReset}>
                            <label className="form-field">
                                <span>OTP</span>
                                <input
                                    className="input"
                                    inputMode="numeric"
                                    pattern="\d{6}"
                                    maxLength={6}
                                    value={otp}
                                    onChange={(e) => setOtp(e.target.value)}
                                    placeholder="6-digit code"
                                    required
                                />
                            </label>
                            <label className="form-field">
                                <span>New password</span>
                                <input
                                    className="input"
                                    type="password"
                                    minLength={6}
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    autoComplete="new-password"
                                    required
                                />
                            </label>
                            <button
                                type="submit"
                                className="btn btn-primary btn-block"
                                disabled={loading}
                            >
                                {loading ? "Resetting..." : "Reset password"}
                            </button>
                        </form>
                    )}

                    {message && !error && <div className="alert success">{message}</div>}
                    {error && <div className="alert">{error}</div>}

                    <p className="auth-switch">
                        Remembered it?{" "}
                        <button
                            type="button"
                            className="btn-link"
                            onClick={() => navigate("/login")}
                        >
                            Back to login
                        </button>
                    </p>
                </div>
            </section>
        </div>
    );
}

export default ForgotPasswordPage;
