import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getClass } from "../fetcher/cache-manager.js";

export function registerLookupClassTool(server: McpServer): void {
  server.tool(
    "lookup_class",
    "Look up a CustomNPCs API class, returning all its methods and fields. Use this to see what methods are available on an interface like IPlayer, ICustomNpc, IWorld, etc.",
    {
      version: z
        .string()
        .describe('Minecraft version (e.g. "1.12.2", "1.16.5", "1.20.1")'),
      class_name: z
        .string()
        .describe(
          'Simple class name (e.g. "IPlayer", "ICustomNpc", "IWorld", "IItemStack")'
        ),
    },
    async ({ version, class_name }) => {
      try {
        const apiClass = await getClass(version, class_name);
        if (!apiClass) {
          return {
            content: [
              {
                type: "text",
                text: `Class '${class_name}' not found in CNPC API for MC ${version}.\nTip: Class names are case-sensitive and usually start with 'I' (e.g. IPlayer, IWorld).`,
              },
            ],
            isError: true,
          };
        }

        const lines: string[] = [];
        lines.push(`${apiClass.fullName}`);
        if (apiClass.superInterfaces.length > 0) {
          lines.push(`Extends: ${apiClass.superInterfaces.join(", ")}`);
        }
        lines.push("");

        if (apiClass.methods.length > 0) {
          lines.push(`Methods (${apiClass.methods.length}):`);
          for (const m of apiClass.methods) {
            const desc = m.description ? `  — ${m.description}` : "";
            lines.push(`  ${m.returnType} ${m.signature}${desc}`);
          }
        }

        if (apiClass.fields.length > 0) {
          lines.push("");
          lines.push(`Fields (${apiClass.fields.length}):`);
          for (const f of apiClass.fields) {
            const desc = f.description ? `  — ${f.description}` : "";
            lines.push(`  ${f.returnType} ${f.signature}${desc}`);
          }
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
