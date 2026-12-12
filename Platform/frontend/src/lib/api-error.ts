type ApiErrorShape = {
    response?: {
        status?: number;
        data?: { message?: unknown };
    };
};

/** HTTP status of a failed axios request, when there is one. */
export const apiStatus = (error: unknown) =>
    (error as ApiErrorShape)?.response?.status;

/** Laravel's `message` from a failed request, with a local fallback. */
export const apiMessage = (error: unknown, fallback: string) => {
    const message = (error as ApiErrorShape)?.response?.data?.message;

    return typeof message === "string" && message.length > 0 ? message : fallback;
};
