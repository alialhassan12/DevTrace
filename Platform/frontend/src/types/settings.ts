import type { Project } from "./project";

/** `GET /workspace/{projectId}/settings` and the rename response. */
export interface ProjectSettingsResponse {
    project: Project;
}

/** `PUT /workspace/{projectId}/settings/api-key/regenerate` */
export interface RegeneratedApiKey {
    api_key: string;
    api_key_prefix: string;
}

export interface UpdateProjectNameInput {
    name: string;
}
