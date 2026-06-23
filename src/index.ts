#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerLookupClassTool } from "./tools/lookup-class.js";
import { registerLookupMethodTool } from "./tools/lookup-method.js";
import { registerListPackagesTool } from "./tools/list-packages.js";
import { registerSearchApiTool } from "./tools/search-api.js";
import { registerGetApiOverviewTool } from "./tools/get-api-overview.js";

const server = new McpServer({
  name: "cnpc-api",
  version: "1.0.0",
});

registerLookupClassTool(server);
registerLookupMethodTool(server);
registerListPackagesTool(server);
registerSearchApiTool(server);
registerGetApiOverviewTool(server);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("cnpc-api-mcp server running on stdio");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
