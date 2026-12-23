import type { RequestDetail } from "./request";

/** One row from `GET /workspace/{projectId}/errors`. */
export interface ErrorListItem {
    event_id: string;
    received_at: string;
    method: string | null;
    path: string | null;
    route: string | null;
    status_code: number | null;
    duration_ms: number | null;
    outcome: string;
    error_name: string | null;
    error_message: string | null;
}

/** Full event from `GET /workspace/{projectId}/errors/{eventId}`. */
export type ErrorDetail = RequestDetail;
