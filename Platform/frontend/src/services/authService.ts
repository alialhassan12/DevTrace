import axiosInstance from "../lib/axios";
import { LoginFormData } from "../schemas/auth/loginSchema";
import { RegisterFormData } from "../schemas/auth/registerSchema";

export const login = async (data: LoginFormData) => {
    try {
        const response = await axiosInstance.post("/auth/login", data);
        if (response.data?.token) {
            localStorage.setItem("auth_token", response.data.token);
        }
        return response?.data?.user;
    } catch (e: any) {
        throw e?.response?.data?.message || "Something went wrong!";
    }
};

export const register = async (data: RegisterFormData) => {
    try {
        const response = await axiosInstance.post("/auth/register", data);
        if (response.data?.token) {
            localStorage.setItem("auth_token", response.data.token);
        }
        return response?.data?.user;
    } catch (e: any) {
        throw e?.response?.data?.message || "Something went wrong!";
    }
};

export const logout = async () => {
    try {
        await axiosInstance.post("/auth/logout");
        localStorage.removeItem("auth_token");
    } catch (error: any) {
        throw error?.response?.data?.message || "Something went wrong";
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
    } catch (error: any) {
        throw error?.response?.data?.message || "Something went wrong";
    }
};
