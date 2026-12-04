import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getToken, removeToken, setToken } from "./token";

describe("token utility", () => {
    beforeEach(() => {
        localStorage.clear();
    });

    afterEach(() => {
        localStorage.clear();
    });

    it("stores and retrieves the JWT token under the 'token' key", () => {
        setToken("jwt-abc-123");

        expect(localStorage.getItem("token")).toBe("jwt-abc-123");
        expect(getToken()).toBe("jwt-abc-123");
    });

    it("returns null when no token is stored", () => {
        expect(getToken()).toBeNull();
    });

    it("overwrites an existing token when setToken is called again", () => {
        setToken("first-token");
        setToken("second-token");

        expect(getToken()).toBe("second-token");
    });

    it("removes the stored token", () => {
        setToken("temp-token");
        removeToken();

        expect(getToken()).toBeNull();
        expect(localStorage.getItem("token")).toBeNull();
    });
});
