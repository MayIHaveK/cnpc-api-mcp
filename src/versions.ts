/**
 * CNPC JavaDoc version configuration.
 *
 * Maps Minecraft versions to their API documentation URLs.
 */

export interface VersionConfig {
  /** Base URL for the JavaDoc site (no trailing slash). */
  baseUrl: string;
  /** Parser type to use. */
  parser: "javadoc" | "goodbird";
  /** Display label. */
  label: string;
}

export const VERSION_TABLE: Record<string, VersionConfig> = {
  "1.7.10": {
    baseUrl: "https://www.kodevelopment.nl/customnpcs/api/1.7.10",
    parser: "javadoc",
    label: "1.7.10 (standard)",
  },
  "1.8.9": {
    baseUrl: "https://www.kodevelopment.nl/customnpcs/api/1.8.9",
    parser: "javadoc",
    label: "1.8.9",
  },
  "1.9.4": {
    baseUrl: "https://www.kodevelopment.nl/customnpcs/api/1.9.4",
    parser: "javadoc",
    label: "1.9.4",
  },
  "1.10.2": {
    baseUrl: "https://www.kodevelopment.nl/customnpcs/api/1.10.2",
    parser: "javadoc",
    label: "1.10.2",
  },
  "1.11.2": {
    baseUrl: "https://www.kodevelopment.nl/customnpcs/api/1.11.2",
    parser: "javadoc",
    label: "1.11.2",
  },
  "1.12.2": {
    baseUrl: "https://www.kodevelopment.nl/customnpcs/api/1.12.2",
    parser: "javadoc",
    label: "1.12.2",
  },
  "1.16.5": {
    baseUrl: "https://www.kodevelopment.nl/customnpcs/api/1.16.5",
    parser: "javadoc",
    label: "1.16.5",
  },
  "1.18.2": {
    baseUrl: "https://www.kodevelopment.nl/customnpcs/api/1.18.2",
    parser: "javadoc",
    label: "1.18.2",
  },
  "1.20.1": {
    baseUrl: "https://goodbird-git.github.io/CNPC-Unofficial-1.20.1-ScriptingDoc",
    parser: "goodbird",
    label: "1.20.1 (Goodbird port)",
  },
};

/**
 * Find the best matching version config for a user-specified version.
 * Returns exact match or closest lower version.
 */
export function resolveVersion(version: string): { key: string; config: VersionConfig } | null {
  // Exact match
  if (version in VERSION_TABLE) {
    return { key: version, config: VERSION_TABLE[version] };
  }

  // Find closest lower version
  const sortedVersions = Object.keys(VERSION_TABLE).sort(compareVersions);
  let best: string | null = null;

  for (const v of sortedVersions) {
    if (compareVersions(v, version) <= 0) {
      best = v;
    } else {
      break;
    }
  }

  if (best) {
    return { key: best, config: VERSION_TABLE[best] };
  }
  return null;
}

function compareVersions(a: string, b: string): number {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const na = pa[i] ?? 0;
    const nb = pb[i] ?? 0;
    if (na !== nb) return na - nb;
  }
  return 0;
}
