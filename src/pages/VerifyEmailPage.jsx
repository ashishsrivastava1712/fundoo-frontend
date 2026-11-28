import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { verifyEmail } from "../services/authService";

/*
 * Component Name : VerifyEmailPage
 * Description    : Verifies account email using token sent in SMTP email.
 * Author         : Ashish Srivastava
 * Date           : 28/11/2026
 */

function VerifyEmailPage() {
    const [searchParams] = useSearchParams();
    const token = searchParams.get("token");

    const [status, setStatus] = useState("verifying"); // verifying, success, error
    const [message, setMessage] = useState("Verifying your email address, please wait...");

    useEffect(() => {
        if (!token) {
            setStatus("error");
            setMessage("Invalid verification link. Token is missing.");
            return;
        }

        verifyEmail(token)
            .then((data) => {
                setStatus("success");
                setMessage(data.message || "Your email has been verified successfully!");
            })
            .catch((error) => {
                setStatus("error");
                setMessage(
                    error.response?.data?.message ||
                    "Verification failed or the link has expired."
                );
            });
    }, [token]);

    return (
        <div className="auth-shell">
            <section className="auth-hero">
                <div className="auth-logo">
                    <span className="auth-logo-mark">✦</span>
                    Fundoo Notes
                </div>
                <div className="auth-hero-copy">
                    <h1>Secure, verified access to your thoughts.</h1>
                    <p>
                        Email verification ensures account safety and protects your notes and personal reminders.
                    </p>
                </div>
                <div className="auth-hero-footer">
                    Simple, focused and made for your everyday thoughts.
                </div>
            </section>

            <section className="auth-pane">
                <div className="auth-card" style={{ textAlign: "center" }}>
                    {status === "verifying" && (
                        <>
                            <div style={{ fontSize: "48px", marginBottom: "16px" }}>⏳</div>
                            <h2>Verifying Your Email</h2>
                            <p className="auth-subtitle">{message}</p>
                        </>
                    )}

                    {status === "success" && (
                        <>
                            <div style={{ fontSize: "48px", marginBottom: "16px" }}>✅</div>
                            <h2>Account Verified!</h2>
                            <p className="auth-subtitle" style={{ color: "#16a34a", fontWeight: "600" }}>
                                {message}
                            </p>
                            <Link to="/login" className="btn btn-primary btn-block" style={{ marginTop: "24px", display: "inline-block", textAlign: "center" }}>
                                Proceed to Sign In
                            </Link>
                        </>
                    )}

                    {status === "error" && (
                        <>
                            <div style={{ fontSize: "48px", marginBottom: "16px" }}>❌</div>
                            <h2>Verification Failed</h2>
                            <p className="auth-subtitle" style={{ color: "#dc2626" }}>
                                {message}
                            </p>
                            <div style={{ marginTop: "24px", display: "flex", gap: "12px", justifyContent: "center" }}>
                                <Link to="/register" className="btn btn-secondary">
                                    Register Again
                                </Link>
                                <Link to="/login" className="btn btn-primary">
                                    Go to Sign In
                                </Link>
                            </div>
                        </>
                    )}
                </div>
            </section>
        </div>
    );
}

export default VerifyEmailPage;
