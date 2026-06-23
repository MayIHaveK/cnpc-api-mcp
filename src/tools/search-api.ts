import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { searchApi } from "../fetcher/cache-manager.js";

export function registerSearchApiTool(server: McpServer): void {
  server.tool(
    "search_api",
    "Search across all CustomNPCs API classes for methods/fields matching a query. Useful when you don't know which class a method belongs to.",
    {
      version: z
        .string()
        .describe('Minecraft version (e.g. "1.12.2", "1.16.5")'),
      query: z
        .string()
        .describe(
          'Search term (method/field name or part of it, e.g. "health", "position", "faction")'
        ),
    },
    async ({ version, query }) => {
      try {
        const results = await searchApi(version, query, 20);

        if (results.length === 0) {
          return {
            content: [
              {
                type: "text",
                text: `No API members matching '${query}' found in CNPC API for MC ${version}.`,
              },
            ],
          };
        }

        const lines: string[] = [];
        lines.push(
          `Found ${results.length} results for '${query}' in CNPC API (MC ${version}):`
        );
        lines.push("");

        for (const r of results) {
          lines.push(`  ${r.className}.${r.member}: ${r.returnType} ${r.signature}`);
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
