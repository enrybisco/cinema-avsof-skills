import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { STRUMENTI } from "./strumenti.mjs";

const server = new McpServer({ name: "cinema-avsof-locale", title: "Cinema AVSOF · strumenti locali", version: __VERSIONE__ });
for (const { nome, titolo, descrizione, schema, esegui } of STRUMENTI) {
  server.registerTool(nome, { title: titolo, description: descrizione, inputSchema: schema,
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } }, (dati) => {
    try {
      const esito = esegui(dati);
      return { content: [{ type: "text", text: JSON.stringify(esito, null, 2) }], structuredContent: esito };
    } catch (errore) {
      return { isError: true, content: [{ type: "text", text: errore instanceof Error ? errore.message : "Dati non validi." }] };
    }
  });
}
await server.connect(new StdioServerTransport());
