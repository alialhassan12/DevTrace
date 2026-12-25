export const ENVIRONMENTS = ["development", "production"] as const;

export type Environment = (typeof ENVIRONMENTS)[number];

/** URL values are untrusted; anything other than production is development. */
export function parseEnvironment(value: string | null | undefined): Environment {
    return value === "production" ? "production" : "development";
}
