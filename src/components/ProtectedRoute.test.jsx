import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import { removeToken, setToken } from "../utils/token";

function renderWithRouter() {
    return render(
        <MemoryRouter initialEntries={["/dashboard"]}>
            <Routes>
                <Route path="/login" element={<div>Login Screen</div>} />
                <Route element={<ProtectedRoute />}>
                    <Route path="/dashboard" element={<div>Secret Dashboard</div>} />
                </Route>
            </Routes>
        </MemoryRouter>
    );
}

describe("ProtectedRoute", () => {
    beforeEach(() => {
        removeToken();
    });

    afterEach(() => {
        removeToken();
    });

    it("redirects unauthenticated users to /login", () => {
        renderWithRouter();

        expect(screen.getByText("Login Screen")).toBeInTheDocument();
        expect(screen.queryByText("Secret Dashboard")).not.toBeInTheDocument();
    });

    it("renders nested outlet content when a JWT token is present", () => {
        setToken("valid-jwt");
        renderWithRouter();

        expect(screen.getByText("Secret Dashboard")).toBeInTheDocument();
        expect(screen.queryByText("Login Screen")).not.toBeInTheDocument();
    });
});
