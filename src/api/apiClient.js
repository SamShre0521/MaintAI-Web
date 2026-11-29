import axios from "axios";
import { clearStoredAuth } from "../features/auth/authStorage.js";

const DEFAULT_API_BASE_URL = "https://maintai-backend-uat.onrender.com/api";

const apiClient = axios.create({
    baseURL: import.meta.env?.VITE_API_BASE_URL || DEFAULT_API_BASE_URL,
    headers: {
        "Content-Type": "application/json",
    },
});

const publicAuthPaths = [
    "/auth/login",
    "/auth/signup",
    "/auth/forgot-password",
    "/auth/reset-password",
];

// Automatically attach JWT token
apiClient.interceptors.request.use((config) => {

    if (publicAuthPaths.includes(config.url)) return config;

    const token = localStorage.getItem("token");

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        const isUnauthorized = error.response?.status === 401;
        const isPublicAuthRequest = publicAuthPaths.includes(error.config?.url);

        if (isUnauthorized && !isPublicAuthRequest) {
            clearStoredAuth();

            if (window.location.pathname !== "/") {
                window.location.replace("/");
            }
        }

        return Promise.reject(error);
    },
);

export default apiClient;
