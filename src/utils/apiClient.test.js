import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import apiClient from "./apiClient";
import { getToken, setToken } from "./token";

describe("apiClient utility", () => {
    const originalLocation = window.location;
    let assignMock;

    beforeEach(() => {
        localStorage.clear();
        assignMock = vi.fn();
        Object.defineProperty(window, "location", {
            configurable: true,
            value: {
                ...originalLocation,
                assign: assignMock
            }
        });
    });

    afterEach(() => {
        localStorage.clear();
        Object.defineProperty(window, "location", {
            configurable: true,
            value: originalLocation
        });
    });

    it("configures JSON content type header", () => {
        expect(apiClient.defaults.headers["Content-Type"]).toBe("application/json");
    });

    it("attaches Bearer token header when token exists in localStorage", () => {
        setToken("my-jwt-token");
        const requestFulfilled = apiClient.interceptors.request.handlers[0].fulfilled;

        const config = requestFulfilled({ headers: {} });

        expect(config.headers.Authorization).toBe("Bearer my-jwt-token");
    });

    it("does not attach Authorization header when no token exists", () => {
        const requestFulfilled = apiClient.interceptors.request.handlers[0].fulfilled;

        const config = requestFulfilled({ headers: {} });

        expect(config.headers.Authorization).toBeUndefined();
    });

    it("passes successful responses straight through", () => {
        const responseFulfilled = apiClient.interceptors.response.handlers[0].fulfilled;
        const response = { status: 200, data: { ok: true } };

        expect(responseFulfilled(response)).toBe(response);
    });

    it("clears token and redirects to /login on 401 from protected endpoints", async () => {
        setToken("expired-token");
        const responseRejected = apiClient.interceptors.response.handlers[0].rejected;
        const error = {
            config: { url: "/api/notes" },
            response: { status: 401 }
        };

        await expect(responseRejected(error)).rejects.toBe(error);
        expect(getToken()).toBeNull();
        expect(assignMock).toHaveBeenCalledWith("/login");
    });

    it.each([
        "/api/users/login",
        "/api/users/forgot-password",
        "/api/users/reset-password"
    ])("does not redirect or clear token on 401 for public auth call %s", async (url) => {
        setToken("existing-token");
        const responseRejected = apiClient.interceptors.response.handlers[0].rejected;
        const error = {
            config: { url },
            response: { status: 401 }
        };

        await expect(responseRejected(error)).rejects.toBe(error);
        expect(getToken()).toBe("existing-token");
        expect(assignMock).not.toHaveBeenCalled();
    });

    it("does not redirect on non-401 errors", async () => {
        setToken("valid-token");
        const responseRejected = apiClient.interceptors.response.handlers[0].rejected;
        const error = {
            config: { url: "/api/notes" },
            response: { status: 500 }
        };

        await expect(responseRejected(error)).rejects.toBe(error);
        expect(getToken()).toBe("valid-token");
        expect(assignMock).not.toHaveBeenCalled();
    });
});
