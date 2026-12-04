import { beforeEach, describe, expect, it, vi } from "vitest";

const apiMocks = vi.hoisted(() => ({
    get: vi.fn(),
    post: vi.fn()
}));

vi.mock("../utils/apiClient", () => ({
    default: apiMocks
}));

import {
    forgotPassword,
    getCurrentUser,
    loginUser,
    logoutUser,
    registerUser,
    resetPassword,
    verifyEmail
} from "./authService";

describe("authService", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("registerUser posts user payload and returns response data", async () => {
        const payload = { firstName: "Ashish", email: "a@test.com", password: "secret" };
        apiMocks.post.mockResolvedValue({ data: { id: 1, email: "a@test.com" } });

        const result = await registerUser(payload);

        expect(apiMocks.post).toHaveBeenCalledWith("/api/users/register", payload);
        expect(result).toEqual({ id: 1, email: "a@test.com" });
    });

    it("loginUser posts credentials and returns JWT response", async () => {
        const credentials = { email: "a@test.com", password: "secret" };
        apiMocks.post.mockResolvedValue({ data: { token: "jwt-123" } });

        const result = await loginUser(credentials);

        expect(apiMocks.post).toHaveBeenCalledWith("/api/users/login", credentials);
        expect(result).toEqual({ token: "jwt-123" });
    });

    it("getCurrentUser fetches /api/users/me", async () => {
        apiMocks.get.mockResolvedValue({ data: { firstName: "Ashish", email: "a@test.com" } });

        const result = await getCurrentUser();

        expect(apiMocks.get).toHaveBeenCalledWith("/api/users/me");
        expect(result).toEqual({ firstName: "Ashish", email: "a@test.com" });
    });

    it("logoutUser posts to /api/users/logout", async () => {
        apiMocks.post.mockResolvedValue({ data: { message: "Logged out" } });

        const result = await logoutUser();

        expect(apiMocks.post).toHaveBeenCalledWith("/api/users/logout");
        expect(result).toEqual({ message: "Logged out" });
    });

    it("forgotPassword posts email object to /api/users/forgot-password", async () => {
        apiMocks.post.mockResolvedValue({ data: { message: "OTP sent" } });

        const result = await forgotPassword("a@test.com");

        expect(apiMocks.post).toHaveBeenCalledWith("/api/users/forgot-password", {
            email: "a@test.com"
        });
        expect(result).toEqual({ message: "OTP sent" });
    });

    it("resetPassword posts reset data to /api/users/reset-password", async () => {
        const payload = { email: "a@test.com", otp: "123456", newPassword: "newpassword" };
        apiMocks.post.mockResolvedValue({ data: { message: "Password reset" } });

        const result = await resetPassword(payload);

        expect(apiMocks.post).toHaveBeenCalledWith("/api/users/reset-password", payload);
        expect(result).toEqual({ message: "Password reset" });
    });

    it("verifyEmail URL-encodes the token and calls GET /api/users/verify-email", async () => {
        apiMocks.get.mockResolvedValue({ data: { message: "Verified" } });

        const result = await verifyEmail("tok+en/123=");

        expect(apiMocks.get).toHaveBeenCalledWith(
            "/api/users/verify-email?token=tok%2Ben%2F123%3D"
        );
        expect(result).toEqual({ message: "Verified" });
    });
});
