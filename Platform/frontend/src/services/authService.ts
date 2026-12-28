import axiosInstance from "../lib/axios";
import { apiMessage, apiStatus } from "../lib/api-error";
import { LoginFormData } from "../schemas/auth/loginSchema";
import { RegisterFormData } from "../schemas/auth/registerSchema";

export const login = async (data: LoginFormData) => {
    try {
        const response = await axiosInstance.post("/auth/login", data);
        if (response.data?.token) {
            localStorage.setItem("auth_token", response.data.token);
        }
        return response?.data?.user;
    } catch (error) {
        throw apiMessage(error, "Something went wrong!");
    }
};

export const register = async (data: RegisterFormData) => {
    try {
        const response = await axiosInstance.post("/auth/register", data);
        if (response.data?.token) {
            localStorage.setItem("auth_token", response.data.token);
        }
        return response?.data?.user;
    } catch (error) {
        throw apiMessage(error, "Something went wrong!");
    }
};

export const logout = async () => {
    try {
        await axiosInstance.post("/auth/logout");
    } catch {
        // A missing or already-expired token is still a local sign-out.
    } finally {
        localStorage.removeItem("auth_token");
    }
};

export const checkAuth = async () => {
    try {
        const token = localStorage.getItem("auth_token");
        if (!token) {
            return null;
        }

        const response = await axiosInstance.get("/auth/me");
        return response?.data?.user;
    } catch (error) {
        // A rejected token can never work again; drop it so the next visit
        // starts from a clean signed-out state instead of retrying it.
        if (apiStatus(error) === 401) {
            localStorage.removeItem("auth_token");
        }
        throw apiMessage(error, "Something went wrong");
    }
};

export const OAuthRedirect = async (provider: string) => {
    try {
        const response = await axiosInstance.get(`/auth/${provider}/redirect`);
        return response?.data?.url;
    } catch (error) {
        throw apiMessage(error, "Something went wrong");
    }
};
