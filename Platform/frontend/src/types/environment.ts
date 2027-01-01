export interface Environment {
    id: string;
    project_id: string;
    name: string;
    slug: string;
    description: string | null;
    is_default: boolean;
    created_at: string | null;
    updated_at: string | null;
}

const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** URL values are untrusted; only a UUID is a usable environment id. */
export function parseEnvironmentId(
    value: string | null | undefined,
): string | null {
    if (!value) return null;

    const trimmed = value.trim();

    return UUID_PATTERN.test(trimmed) ? trimmed.toLowerCase() : null;
}

export function findEnvironment(
    environments: Environment[] | null | undefined,
    id: string | null | undefined,
): Environment | null {
    const environmentId = parseEnvironmentId(id);
    if (!environmentId || !environments?.length) return null;

    return (
        environments.find(
            (environment) =>
                environment.id.toLowerCase() === environmentId,
        ) ?? null
    );
}

export function getDefaultEnvironment(
    environments: Environment[] | null | undefined,
): Environment | null {
    if (!environments?.length) return null;

    return (
        environments.find((environment) => environment.is_default) ??
        environments[0]
    );
}

export function formatEnvironmentLabel(environment: Environment): string {
    const label = environment.name?.trim() || environment.slug;

    return label
        ? label.charAt(0).toUpperCase() + label.slice(1)
        : "Environment";
}

export function isProductionEnvironment(environment: Environment): boolean {
    return environment.slug.toLowerCase() === "production";
}
