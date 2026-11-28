import apiClient from "../utils/apiClient";

/*
 * Service Name : AuthService
 * Description  : Handles registration, login, profile, logout and
 *                password recovery API calls.
 * Author       : Ashish Srivastava
 * Date         : 25/11/2026
 */

// Sends user registration details to the backend.
export const registerUser = async (userData) => {
    const response = await apiClient.post("/api/users/register", userData);
    return response.data;
};

// Authenticates user and returns the JWT response.
export const loginUser = async (credentials) => {
    const response = await apiClient.post("/api/users/login", credentials);
    return response.data;
};

// Fetches the authenticated user's profile.
export const getCurrentUser = async () => {
    const response = await apiClient.get("/api/users/me");
    return response.data;
};

// Invalidates the current token on the server.
export const logoutUser = async () => {
    const response = await apiClient.post("/api/users/logout");
    return response.data;
};

// Requests a password-reset OTP.
export const forgotPassword = async (email) => {
    const response = await apiClient.post("/api/users/forgot-password", { email });
    return response.data;
};

// Resets the password with the OTP.
export const resetPassword = async (data) => {
    const response = await apiClient.post("/api/users/reset-password", data);
    return response.data;
};

// Verifies email address via token link.
export const verifyEmail = async (token) => {
    const response = await apiClient.get(`/api/users/verify-email?token=${encodeURIComponent(token)}`);
    return response.data;
};
