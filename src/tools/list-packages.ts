import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getPackages } from "../fetcher/cache-manager.js";
import { VERSION_TABLE } from "../versions.js";

export function registerListPackagesTool(server: McpServer): void {
  server.tool(
    "list_packages",
    "List all available CustomNPCs API packages and classes for a Minecraft version. Use this to discover what interfaces are available.",
    {
      version: z
        .string()
        .describe('Minecraft version (e.g. "1.12.2", "1.16.5", "1.20.1")'),
    },
    async ({ version }) => {
      try {
        const packages = await getPackages(version);

        if (packages.length === 0) {
          return {
            content: [
              {
                type: "text",
                text: `No packages found for MC ${version}. Available versions: ${Object.keys(VERSION_TABLE).join(", ")}`,
              },
            ],
          };
        }

        const lines: string[] = [];
        lines.push(`CustomNPCs API packages for MC ${version}:`);
        lines.push("");

        for (const pkg of packages) {
          lines.push(`${pkg.name}`);
          if (pkg.classes.length > 0) {
            for (const cls of pkg.classes) {
              lines.push(`  ${cls}`);
            }
          }
          lines.push("");
        }

        return { content: [{ type: "text", text: lines.join("\n") }] };
      } catch (err: any) {
        return {
          content: [{ type: "text", text: `Error: ${err.message}` }],
          isError: true,
        };
      }
    }
  );
}
