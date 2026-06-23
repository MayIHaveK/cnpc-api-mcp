import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getClass } from "../fetcher/cache-manager.js";

export function registerLookupMethodTool(server: McpServer): void {
  server.tool(
    "lookup_method",
    "Look up a specific method on a CustomNPCs API class. Returns the method signature, return type, and description.",
    {
      version: z
        .string()
        .describe('Minecraft version (e.g. "1.12.2", "1.16.5")'),
      class_name: z
        .string()
        .describe('Class name (e.g. "IPlayer", "ICustomNpc")'),
      method_name: z
        .string()
        .describe('Method name to look up (e.g. "getHealth", "setPosition")'),
    },
    async ({ version, class_name, method_name }) => {
      try {
        const apiClass = await getClass(version, class_name);
        if (!apiClass) {
          return {
            content: [
              {
                type: "text",
                text: `Class '${class_name}' not found in CNPC API for MC ${version}.`,
              },
            ],
            isError: true,
          };
        }

        const methodLower = method_name.toLowerCase();
        const matches = apiClass.methods.filter(
          (m) => m.name.toLowerCase() === methodLower
        );

        if (matches.length === 0) {
          // Try substring match
          const partial = apiClass.methods.filter((m) =>
            m.name.toLowerCase().includes(methodLower)
          );

          if (partial.length > 0) {
            const lines = [
              `No exact match for '${method_name}' on ${class_name}. Similar methods:`,
              "",
            ];
            for (const m of partial.slice(0, 10)) {
              lines.push(`  ${m.returnType} ${m.signature}`);
            }
            return { content: [{ type: "text", text: lines.join("\n") }] };
          }

          return {
            content: [
              {
                type: "text",
                text: `Method '${method_name}' not found on ${class_name} (MC ${version}).\nUse lookup_class to see all available methods.`,
              },
            ],
          };
        }

        const lines: string[] = [];
        lines.push(`${class_name}.${method_name} (MC ${version}):`);
        lines.push("");
        for (const m of matches) {
          lines.push(`  ${m.returnType} ${m.signature}`);
          if (m.description) {
            lines.push(`    ${m.description}`);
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
