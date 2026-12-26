import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { TOOLS } from "./tools.mjs";

const server = new McpServer({ name: "cinema-avsof-local", title: "Cinema AVSOF · local tools", version: __VERSION__ });
for (const { name, title, description, schema, run } of TOOLS) {
  server.registerTool(name, { title, description, inputSchema: schema,
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } }, (data) => {
    try {
      const result = run(data);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }], structuredContent: result };
    } catch (error) {
      return { isError: true, content: [{ type: "text", text: error instanceof Error ? error.message : "Invalid data." }] };
    }
  });
}
await server.connect(new StdioServerTransport());
