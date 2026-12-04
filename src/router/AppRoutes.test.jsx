import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Outlet } from "react-router-dom";
import { removeToken, setToken } from "../utils/token";

vi.mock("../pages/RegisterPage", () => ({ default: () => <div>Register Page</div> }));
vi.mock("../pages/LoginPage", () => ({ default: () => <div>Login Page</div> }));
vi.mock("../pages/ForgotPasswordPage", () => ({ default: () => <div>Forgot Password Page</div> }));
vi.mock("../pages/VerifyEmailPage", () => ({ default: () => <div>Verify Email Page</div> }));
vi.mock("../pages/DashboardPage", () => ({ default: () => <div>Dashboard Page</div> }));
vi.mock("../pages/ReminderPage", () => ({ default: () => <div>Reminder Page</div> }));
vi.mock("../pages/ArchivePage", () => ({ default: () => <div>Archive Page</div> }));
vi.mock("../pages/TrashPage", () => ({ default: () => <div>Trash Page</div> }));
vi.mock("../layouts/AppLayout", () => ({
    default: () => (
        <div data-testid="app-layout">
            <Outlet />
        </div>
    )
}));

import AppRoutes from "./AppRoutes";

function renderRoute(initialEntry) {
    return render(
        <MemoryRouter initialEntries={[initialEntry]}>
            <AppRoutes />
        </MemoryRouter>
    );
}

describe("AppRoutes", () => {
    beforeEach(() => {
        removeToken();
    });

    afterEach(() => {
        removeToken();
    });

    it.each([
        ["/register", "Register Page"],
        ["/login", "Login Page"],
        ["/forgot-password", "Forgot Password Page"],
        ["/verify-email?token=abc", "Verify Email Page"]
    ])("renders public route %s", (path, text) => {
        renderRoute(path);
        expect(screen.getByText(text)).toBeInTheDocument();
    });

    it("redirects unknown paths to /register", () => {
        renderRoute("/non-existent");
        expect(screen.getByText("Register Page")).toBeInTheDocument();
    });

    it.each(["/dashboard", "/reminders", "/archive", "/trash"])(
        "redirects unauthenticated access to %s to /login",
        (path) => {
            renderRoute(path);
            expect(screen.getByText("Login Page")).toBeInTheDocument();
        }
    );

    it.each([
        ["/dashboard", "Dashboard Page"],
        ["/reminders", "Reminder Page"],
        ["/archive", "Archive Page"],
        ["/trash", "Trash Page"]
    ])("renders protected route %s inside AppLayout when authenticated", (path, text) => {
        setToken("valid-jwt");
        renderRoute(path);

        expect(screen.getByTestId("app-layout")).toBeInTheDocument();
        expect(screen.getByText(text)).toBeInTheDocument();
    });
});
