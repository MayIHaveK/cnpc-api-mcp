import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { VERSION_TABLE, resolveVersion } from "../versions.js";
import {
  parseOverview,
  parsePackageSummary,
  parseClassPage,
  type ApiClass,
  type ApiPackage,
} from "./javadoc-parser.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const CACHE_DIR = path.resolve(__dirname, "../../.api-cache");

// ============================================================================
// HTTP fetch helper
// ============================================================================

async function fetchHtml(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: { "User-Agent": "CNPC-API-MCP/1.0" },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} fetching ${url}`);
  }
  return response.text();
}

// ============================================================================
// Cache file paths
// ============================================================================

function versionCacheDir(mcVersion: string): string {
  return path.join(CACHE_DIR, mcVersion);
}

function classFilePath(mcVersion: string, className: string): string {
  return path.join(versionCacheDir(mcVersion), `${className}.json`);
}

function packagesFilePath(mcVersion: string): string {
  return path.join(versionCacheDir(mcVersion), "_packages.json");
}

// ============================================================================
// Public API
// ============================================================================

/**
 * Get the list of packages and their classes for a version.
 * Fetches from remote if not cached.
 */
export async function getPackages(mcVersion: string): Promise<ApiPackage[]> {
  const resolved = resolveVersion(mcVersion);
  if (!resolved) {
    throw new Error(
      `Unsupported version: ${mcVersion}. Available: ${Object.keys(VERSION_TABLE).join(", ")}`
    );
  }

  const ver = resolved.key;
  const cacheFile = packagesFilePath(ver);

  // Check cache
  if (fs.existsSync(cacheFile)) {
    return JSON.parse(fs.readFileSync(cacheFile, "utf-8"));
  }

  // Fetch overview page
  const { config } = resolved;
  const overviewHtml = await fetchHtml(`${config.baseUrl}/`);
  const packages = parseOverview(overviewHtml);

  // Fetch each package page to get class lists
  for (const pkg of packages) {
    const pkgPath = pkg.name.replace(/\./g, "/");
    try {
      const pkgHtml = await fetchHtml(`${config.baseUrl}/${pkgPath}/package-summary.html`);
      pkg.classes = parsePackageSummary(pkgHtml);
    } catch {
      // Some packages may not have a summary page
      pkg.classes = [];
    }
  }

  // Write cache
  const cacheDir = versionCacheDir(ver);
  fs.mkdirSync(cacheDir, { recursive: true });
  fs.writeFileSync(cacheFile, JSON.stringify(packages, null, 2), "utf-8");

  return packages;
}

/**
 * Get parsed class info for a specific class.
 * Fetches from remote if not cached.
 */
export async function getClass(mcVersion: string, className: string): Promise<ApiClass | null> {
  const resolved = resolveVersion(mcVersion);
  if (!resolved) {
    throw new Error(
      `Unsupported version: ${mcVersion}. Available: ${Object.keys(VERSION_TABLE).join(", ")}`
    );
  }

  const ver = resolved.key;
  const cacheFile = classFilePath(ver, className);

  // Check cache
  if (fs.existsSync(cacheFile)) {
    return JSON.parse(fs.readFileSync(cacheFile, "utf-8"));
  }

  // Need to find the class URL — look up packages first
  const packages = await getPackages(mcVersion);
  let classUrl: string | null = null;

  for (const pkg of packages) {
    if (pkg.classes.includes(className)) {
      const pkgPath = pkg.name.replace(/\./g, "/");
      classUrl = `${resolved.config.baseUrl}/${pkgPath}/${className}.html`;
      break;
    }
  }

  if (!classUrl) {
    return null;
  }

  // Fetch and parse
  const html = await fetchHtml(classUrl);
  const apiClass = parseClassPage(html);

  // Write cache
  const cacheDir = versionCacheDir(ver);
  fs.mkdirSync(cacheDir, { recursive: true });
  fs.writeFileSync(cacheFile, JSON.stringify(apiClass, null, 2), "utf-8");

  return apiClass;
}

/**
 * Search across all classes for a matching method/field name.
 * This loads all cached classes, or fetches them if needed.
 */
export async function searchApi(
  mcVersion: string,
  query: string,
  limit = 20
): Promise<Array<{ className: string; member: string; returnType: string; signature: string }>> {
  const resolved = resolveVersion(mcVersion);
  if (!resolved) {
    throw new Error(
      `Unsupported version: ${mcVersion}. Available: ${Object.keys(VERSION_TABLE).join(", ")}`
    );
  }

  const ver = resolved.key;
  const queryLower = query.toLowerCase();
  const results: Array<{
    className: string;
    member: string;
    returnType: string;
    signature: string;
  }> = [];

  // Get all packages to know what classes exist
  const packages = await getPackages(mcVersion);

  for (const pkg of packages) {
    for (const className of pkg.classes) {
      const apiClass = await getClass(mcVersion, className);
      if (!apiClass) continue;

      for (const method of apiClass.methods) {
        if (
          method.name.toLowerCase().includes(queryLower) ||
          method.signature.toLowerCase().includes(queryLower)
        ) {
          results.push({
            className: apiClass.name,
            member: method.name,
            returnType: method.returnType,
            signature: method.signature,
          });
          if (results.length >= limit) return results;
        }
      }

      for (const field of apiClass.fields) {
        if (
          field.name.toLowerCase().includes(queryLower) ||
          field.signature.toLowerCase().includes(queryLower)
        ) {
          results.push({
            className: apiClass.name,
            member: field.name,
            returnType: field.returnType,
            signature: field.signature,
          });
          if (results.length >= limit) return results;
        }
      }
    }
  }

  return results;
}
