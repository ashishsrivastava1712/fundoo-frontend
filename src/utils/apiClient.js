import axios from "axios";
import { getToken, removeToken } from "./token";

/*
 * Utility Name : apiClient
 * Description  : Axios instance configured from environment variables,
 *                attaching JWT and handling expired sessions.
 * Author       : Ashish Srivastava
 * Date         : 25/11/2026
 */

const baseURL = import.meta.env.VITE_API_BASE_URL;

if (!baseURL) {
    // Fail loudly instead of silently calling a wrong host.
    console.error("VITE_API_BASE_URL is not defined. Create a .env file.");
}

const apiClient = axios.create({
    baseURL,
    headers: {
        "Content-Type": "application/json"
    }
});

apiClient.interceptors.request.use(
    (config) => {
        const token = getToken();

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        const url = error.config?.url || "";
        const isPublicAuthCall = url.includes("/api/users/login")
            || url.includes("/api/users/forgot-password")
            || url.includes("/api/users/reset-password");

        if (error.response?.status === 401 && !isPublicAuthCall) {
            removeToken();
            window.location.assign("/login");
        }

        return Promise.reject(error);
    }
);

export default apiClient;
