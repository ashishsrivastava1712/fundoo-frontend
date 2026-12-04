import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const mocks = vi.hoisted(() => ({
    loginUser: vi.fn(),
    setToken: vi.fn()
}));

vi.mock("../services/authService", () => ({
    loginUser: mocks.loginUser
}));

vi.mock("../utils/token", () => ({
    setToken: mocks.setToken
}));

import LoginPage from "./LoginPage";

function renderLogin() {
    return render(
        <MemoryRouter initialEntries={["/login"]}>
            <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/dashboard" element={<div>Dashboard View</div>} />
                <Route path="/forgot-password" element={<div>Forgot Password View</div>} />
                <Route path="/register" element={<div>Register View</div>} />
            </Routes>
        </MemoryRouter>
    );
}

describe("LoginPage", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("logs in user, saves JWT token, and navigates to /dashboard", async () => {
        mocks.loginUser.mockResolvedValue({ token: "jwt-token-xyz" });
        const user = userEvent.setup();
        renderLogin();

        await user.type(screen.getByLabelText("Email address"), "ashish@example.com");
        await user.type(screen.getByLabelText("Password"), "secret123");
        await user.click(screen.getByRole("button", { name: "Login" }));

        await waitFor(() => {
            expect(mocks.loginUser).toHaveBeenCalledWith({
                email: "ashish@example.com",
                password: "secret123"
            });
            expect(mocks.setToken).toHaveBeenCalledWith("jwt-token-xyz");
            expect(screen.getByText("Dashboard View")).toBeInTheDocument();
        });
    });

    it("shows server error message when login fails", async () => {
        mocks.loginUser.mockRejectedValue({
            response: { data: { message: "Invalid email or password" } }
        });
        const user = userEvent.setup();
        renderLogin();

        await user.type(screen.getByLabelText("Email address"), "wrong@example.com");
        await user.type(screen.getByLabelText("Password"), "badpass");
        await user.click(screen.getByRole("button", { name: "Login" }));

        expect(await screen.findByText("Invalid email or password")).toBeInTheDocument();
        expect(mocks.setToken).not.toHaveBeenCalled();
    });

    it("shows fallback error message when server gives no message", async () => {
        mocks.loginUser.mockRejectedValue(new Error("Network error"));
        const user = userEvent.setup();
        renderLogin();

        await user.type(screen.getByLabelText("Email address"), "a@b.com");
        await user.type(screen.getByLabelText("Password"), "pass");
        await user.click(screen.getByRole("button", { name: "Login" }));

        expect(
            await screen.findByText("Login failed. Please check your credentials.")
        ).toBeInTheDocument();
    });

    it("navigates to /forgot-password and /register from switch buttons", async () => {
        const user = userEvent.setup();
        const { unmount } = renderLogin();

        await user.click(screen.getByRole("button", { name: "Forgot password?" }));
        expect(screen.getByText("Forgot Password View")).toBeInTheDocument();

        unmount();
        renderLogin();
        await user.click(screen.getByRole("button", { name: "Create one" }));
        expect(screen.getByText("Register View")).toBeInTheDocument();
    });
});
