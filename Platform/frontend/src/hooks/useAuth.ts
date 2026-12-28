import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { checkAuth, login, logout, OAuthRedirect, register } from "../services/authService";
import { RegisterFormData } from "../schemas/auth/registerSchema";
import { User } from "../types/user";
import { LoginFormData } from "../schemas/auth/loginSchema";

export const authKeys = {
    all: ["auth"] as const,
    user: ["auth", "user"] as const,
};

export const useAuth = () => {
    return useQuery({
        queryKey: authKeys.user,
        queryFn: () => checkAuth(),
        retry: false,
        staleTime: 5 * 60 * 1000,
    });
};

export const useRegister = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: RegisterFormData) => register(data),
        onSuccess: (user) => {
            queryClient.setQueryData<User>(authKeys.user, user);
        },
    });
};

export const useLogin = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: LoginFormData) => login(data),
        onSuccess: (user) => {
            queryClient.setQueryData<User>(authKeys.user, user);
        },
    });
};

export const useLogout = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => logout(),
        onSuccess: () => {
            queryClient.removeQueries({ queryKey: authKeys.all });
        },
    });
};

export const useOAuthRedirect = () => {
    return useMutation({
        mutationFn: (provider: string) => OAuthRedirect(provider),
        onSuccess: (url) => {
            if (url) {
                window.location.href = url;
            }
        },
        onError: (error) => {
            console.error(error);
        },
    });
};
