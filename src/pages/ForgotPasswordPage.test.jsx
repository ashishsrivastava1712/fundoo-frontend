import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const mocks = vi.hoisted(() => ({
    forgotPassword: vi.fn(),
    resetPassword: vi.fn()
}));

vi.mock("../services/authService", () => ({
    forgotPassword: mocks.forgotPassword,
    resetPassword: mocks.resetPassword
}));

import ForgotPasswordPage from "./ForgotPasswordPage";

function renderForgotPassword() {
    return render(
        <MemoryRouter initialEntries={["/forgot-password"]}>
            <Routes>
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/login" element={<div>Login View</div>} />
            </Routes>
        </MemoryRouter>
    );
}

describe("ForgotPasswordPage", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("completes the two-step OTP request and password reset flow", async () => {
        mocks.forgotPassword.mockResolvedValue({ message: "OTP sent to your email." });
        mocks.resetPassword.mockResolvedValue({ message: "Password updated." });

        const user = userEvent.setup();
        renderForgotPassword();

        expect(screen.getByRole("heading", { name: "Forgot password" })).toBeInTheDocument();

        await user.type(screen.getByLabelText("Email address"), "ashish@example.com");
        await user.click(screen.getByRole("button", { name: "Send OTP" }));

        expect(await screen.findByRole("heading", { name: "Reset password" })).toBeInTheDocument();
        expect(screen.getByText("OTP sent to your email.")).toBeInTheDocument();
        expect(mocks.forgotPassword).toHaveBeenCalledWith("ashish@example.com");

        await user.type(screen.getByLabelText("OTP"), "123456");
        await user.type(screen.getByLabelText("New password"), "newpass123");
        await user.click(screen.getByRole("button", { name: "Reset password" }));

        await waitFor(() => {
            expect(mocks.resetPassword).toHaveBeenCalledWith({
                email: "ashish@example.com",
                otp: "123456",
                newPassword: "newpass123"
            });
            expect(screen.getByText("Login View")).toBeInTheDocument();
        });
    });

    it("shows an error if requesting OTP fails", async () => {
        mocks.forgotPassword.mockRejectedValue({
            response: { data: { message: "User not found" } }
        });
        const user = userEvent.setup();
        renderForgotPassword();

        await user.type(screen.getByLabelText("Email address"), "missing@example.com");
        await user.click(screen.getByRole("button", { name: "Send OTP" }));

        expect(await screen.findByText("User not found")).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "Forgot password" })).toBeInTheDocument();
    });

    it("shows field validation error from resetPassword response", async () => {
        mocks.forgotPassword.mockResolvedValue({ message: "OTP sent" });
        mocks.resetPassword.mockRejectedValue({
            response: {
                data: {
                    validationErrors: { otp: "OTP has expired" },
                    message: "Validation failed"
                }
            }
        });
        const user = userEvent.setup();
        renderForgotPassword();

        await user.type(screen.getByLabelText("Email address"), "ashish@example.com");
        await user.click(screen.getByRole("button", { name: "Send OTP" }));

        await screen.findByRole("heading", { name: "Reset password" });
        await user.type(screen.getByLabelText("OTP"), "654321");
        await user.type(screen.getByLabelText("New password"), "newpass123");
        await user.click(screen.getByRole("button", { name: "Reset password" }));

        expect(await screen.findByText("OTP has expired")).toBeInTheDocument();
    });

    it("navigates back to /login when clicking Back to login", async () => {
        const user = userEvent.setup();
        renderForgotPassword();

        await user.click(screen.getByRole("button", { name: "Back to login" }));
        expect(screen.getByText("Login View")).toBeInTheDocument();
    });
});
