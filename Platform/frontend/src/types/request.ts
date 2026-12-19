export const REQUEST_METHODS = [
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
    "HEAD",
    "OPTIONS",
] as const;

export type RequestMethod = (typeof REQUEST_METHODS)[number];

export const REQUEST_STATUS_CLASSES = ["2xx", "3xx", "4xx", "5xx"] as const;

export type RequestStatusClass = (typeof REQUEST_STATUS_CLASSES)[number];

export const REQUEST_OUTCOMES = ["completed", "aborted", "error"] as const;

export type RequestOutcome = (typeof REQUEST_OUTCOMES)[number];

/** One row from `GET /workspace/{projectId}/requests`. */
export interface RequestListItem {
    id: string;
    project_id: string;
    event_id: string;
    received_at: string;
    occurred_at: string;
    method: string | null;
    path: string | null;
    route: string | null;
    status_code: number | null;
    duration_ms: number | null;
    outcome: string;
    environment: string | null;
}

export interface RequestErrorPayload {
    name?: string | null;
    message?: string | null;
    stack?: string | null;
}

/** Full event from `GET /workspace/{projectId}/requests/{eventId}`. */
export interface RequestDetail extends RequestListItem {
    schema_version: number;
    sdk_name: string | null;
    sdk_version: string | null;
    host_name: string | null;
    user_agent: string | null;
    request_id: string | null;
    request_size_bytes: number | null;
    response_size_bytes: number | null;
    error: RequestErrorPayload | null;
}
