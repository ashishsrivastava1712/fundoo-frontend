import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const mocks = vi.hoisted(() => ({
    registerUser: vi.fn()
}));

vi.mock("../services/authService", () => ({
    registerUser: mocks.registerUser
}));

import RegisterPage from "./RegisterPage";

function renderRegister() {
    return render(
        <MemoryRouter initialEntries={["/register"]}>
            <Routes>
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/login" element={<div>Login View</div>} />
            </Routes>
        </MemoryRouter>
    );
}

describe("RegisterPage", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("submits registration details and shows email verification success alert", async () => {
        mocks.registerUser.mockResolvedValue({ message: "Registered" });
        const user = userEvent.setup();
        renderRegister();

        await user.type(screen.getByLabelText("First name"), "Ashish");
        await user.type(screen.getByLabelText("Email address"), "ashish@example.com");
        await user.type(screen.getByLabelText("Password"), "secure123");
        await user.click(screen.getByRole("button", { name: "Create Account" }));

        await waitFor(() => {
            expect(mocks.registerUser).toHaveBeenCalledWith({
                firstName: "Ashish",
                email: "ashish@example.com",
                password: "secure123"
            });
        });

        expect(
            await screen.findByText(/Registration successful! We have sent a verification link/i)
        ).toBeInTheDocument();
    });

    it("displays API error message when registration fails", async () => {
        mocks.registerUser.mockRejectedValue({
            response: { data: { message: "Email already registered" } }
        });
        const user = userEvent.setup();
        renderRegister();

        await user.type(screen.getByLabelText("First name"), "Ashish");
        await user.type(screen.getByLabelText("Email address"), "dup@example.com");
        await user.type(screen.getByLabelText("Password"), "secure123");
        await user.click(screen.getByRole("button", { name: "Create Account" }));

        expect(await screen.findByText("Email already registered")).toBeInTheDocument();
    });

    it("displays fallback error message when error has no response message", async () => {
        mocks.registerUser.mockRejectedValue(new Error("Offline"));
        const user = userEvent.setup();
        renderRegister();

        await user.type(screen.getByLabelText("First name"), "Ashish");
        await user.type(screen.getByLabelText("Email address"), "a@b.com");
        await user.type(screen.getByLabelText("Password"), "secure123");
        await user.click(screen.getByRole("button", { name: "Create Account" }));

        expect(
            await screen.findByText("Registration failed. Please try again.")
        ).toBeInTheDocument();
    });

    it("navigates to /login when clicking Login instead", async () => {
        const user = userEvent.setup();
        renderRegister();

        await user.click(screen.getByRole("button", { name: "Login instead" }));
        expect(screen.getByText("Login View")).toBeInTheDocument();
    });
});
