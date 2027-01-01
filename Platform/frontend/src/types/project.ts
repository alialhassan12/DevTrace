import type { Environment } from "./environment";

export interface Project {
    id: string;
    name: string;
    slug: string;
    api_key_prefix: string;
    is_active: boolean;
    created_at: string;
    environments: Environment[];
}

/**
 * The creation response. `api_key` is the plaintext key and is returned exactly
 * once — the API stores only its hash, so it can never be shown again.
 */
export interface CreatedProject {
    id: string;
    name: string;
    slug: string;
    api_key: string;
    environments: Environment[];
}

export interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

/** The shape Laravel's paginator serialises to. */
export interface Paginated<T> {
    current_page: number;
    data: T[];
    first_page_url: string;
    from: number | null;
    last_page: number;
    last_page_url: string;
    links: PaginationLink[];
    next_page_url: string | null;
    path: string;
    per_page: number;
    prev_page_url: string | null;
    to: number | null;
    total: number;
}

export type PaginatedProjects = Paginated<Project>;
