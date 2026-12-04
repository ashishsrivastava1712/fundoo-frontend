import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const mocks = vi.hoisted(() => ({
    verifyEmail: vi.fn()
}));

vi.mock("../services/authService", () => ({
    verifyEmail: mocks.verifyEmail
}));

import VerifyEmailPage from "./VerifyEmailPage";

function renderVerify(url) {
    return render(
        <MemoryRouter initialEntries={[url]}>
            <Routes>
                <Route path="/verify-email" element={<VerifyEmailPage />} />
                <Route path="/login" element={<div>Login View</div>} />
                <Route path="/register" element={<div>Register View</div>} />
            </Routes>
        </MemoryRouter>
    );
}

describe("VerifyEmailPage", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("shows error immediately when token query parameter is missing", async () => {
        renderVerify("/verify-email");

        expect(await screen.findByRole("heading", { name: "Verification Failed" })).toBeInTheDocument();
        expect(
            screen.getByText("Invalid verification link. Token is missing.")
        ).toBeInTheDocument();
        expect(mocks.verifyEmail).not.toHaveBeenCalled();
    });

    it("verifies token and renders success state with Sign In link", async () => {
        mocks.verifyEmail.mockResolvedValue({ message: "Email verified!" });
        renderVerify("/verify-email?token=valid-token-123");

        expect(await screen.findByRole("heading", { name: "Account Verified!" })).toBeInTheDocument();
        expect(screen.getByText("Email verified!")).toBeInTheDocument();
        expect(mocks.verifyEmail).toHaveBeenCalledWith("valid-token-123");

        const signInLink = screen.getByRole("link", { name: "Proceed to Sign In" });
        expect(signInLink).toHaveAttribute("href", "/login");
    });

    it("renders server error message when verifyEmail rejects", async () => {
        mocks.verifyEmail.mockRejectedValue({
            response: { data: { message: "Token expired" } }
        });
        renderVerify("/verify-email?token=expired-token");

        expect(await screen.findByRole("heading", { name: "Verification Failed" })).toBeInTheDocument();
        expect(screen.getByText("Token expired")).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Register Again" })).toHaveAttribute("href", "/register");
        expect(screen.getByRole("link", { name: "Go to Sign In" })).toHaveAttribute("href", "/login");
    });

    it("renders fallback error message when rejection has no server message", async () => {
        mocks.verifyEmail.mockRejectedValue(new Error("Server down"));
        renderVerify("/verify-email?token=bad-token");

        expect(await screen.findByRole("heading", { name: "Verification Failed" })).toBeInTheDocument();
        expect(
            screen.getByText("Verification failed or the link has expired.")
        ).toBeInTheDocument();
    });
});
