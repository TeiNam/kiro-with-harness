---
name: mcp-server-patterns
description: Build MCP servers with Node/TypeScript SDK — tools, resources, prompts, Zod validation, stdio vs Streamable HTTP. Use Context7 or official MCP docs for latest API.
origin: harness
workloads: [ai-agent]
---

# MCP Server Patterns

The Model Context Protocol (MCP) lets AI assistants call tools, read resources, and use prompts from your server. Use this skill when building or maintaining MCP servers. The SDK API evolves; check Context7 (query-docs for "MCP") or the official MCP documentation for current method names and signatures.

## When to Use

Use when: implementing a new MCP server, adding tools or resources, choosing stdio vs HTTP, upgrading the SDK, or debugging MCP registration and transport issues.

## How It Works

### Core concepts

- **Tools**: Actions the model can invoke (e.g. search, run a command). Register with `registerTool()` or `tool()` depending on SDK version.
- **Resources**: Read-only data the model can fetch (e.g. file contents, API responses). Register with `registerResource()` or `resource()`. Handlers typically receive a `uri` argument.
- **Prompts**: Reusable, parameterised prompt templates the client can surface (e.g. in Claude Desktop). Register with `registerPrompt()` or equivalent.
- **Transport**: stdio for local clients (e.g. Claude Desktop); Streamable HTTP is preferred for remote (Cursor, cloud). Legacy HTTP/SSE is for backward compatibility.

The Node/TypeScript SDK registers capabilities with `registerTool()` / `registerResource()` / `registerPrompt()` (the older positional `tool()` / `resource()` helpers are deprecated); the official SDK has changed over time. Always verify against the current [MCP docs](https://modelcontextprotocol.io) or Context7.

### Connecting with stdio

For local clients, create a stdio transport and pass it to your server’s connect method. The exact API varies by SDK version (e.g. constructor vs factory). See the official MCP documentation or query Context7 for "MCP stdio server" for the current pattern.

Keep server logic (tools + resources) independent of transport so you can plug in stdio or HTTP in the entrypoint.

### Remote (Streamable HTTP)

For Cursor, cloud, or other remote clients, use **Streamable HTTP** (single MCP HTTP endpoint per current spec). Support legacy HTTP/SSE only when backward compatibility is required.

## Examples

### Install and server setup

SDK v2 (stable, current) splits the old single `@modelcontextprotocol/sdk` package; servers use `@modelcontextprotocol/server` (it depends on zod 4; install zod yourself to define schemas):

```bash
npm install @modelcontextprotocol/server zod
```

```typescript
import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import * as z from "zod/v4";

serveStdio(() => {
  const server = new McpServer({ name: "my-server", version: "1.0.0" });

  // registerTool(name, config, callback)
  server.registerTool(
    "search",
    {
      description: "Search the product catalog",
      inputSchema: z.object({
        query: z.string().describe("Substring to match against product names"),
        limit: z.number().int().max(50).optional(),
      }),
    },
    async ({ query, limit }) => {
      const names = await searchCatalog(query, limit ?? 10);
      return { content: [{ type: "text", text: names.join("\n") }] };
    },
  );

  return server;
});
```

On SDK v1 (`@modelcontextprotocol/sdk`, import from `@modelcontextprotocol/sdk/server/mcp.js`), `registerTool` has the same `(name, config, callback)` shape but `inputSchema` is a raw Zod shape (`{ query: z.string() }`), and you connect a `StdioServerTransport` manually. Resources follow the same pattern with `registerResource()`. Check the [v1→v2 migration guide](https://ts.sdk.modelcontextprotocol.io/v2/migration/upgrade-to-v2) or Context7 before copying signatures.

Use **Zod** (or the SDK’s preferred schema format) for input validation.

## Best Practices

- **Schema first**: Define input schemas for every tool; document parameters and return shape.
- **Errors**: Return structured errors or messages the model can interpret; avoid raw stack traces.
- **Idempotency**: Prefer idempotent tools where possible so retries are safe.
- **Rate and cost**: For tools that call external APIs, consider rate limits and cost; document in the tool description.
- **Versioning**: Pin SDK version in package.json; check release notes when upgrading.

## Official SDKs and Docs

- **JavaScript/TypeScript**: `@modelcontextprotocol/server` / `@modelcontextprotocol/client` (npm, SDK v2; v1 was the single `@modelcontextprotocol/sdk`). Use Context7 with library name "MCP" for current registration and transport patterns.
- **Go**: Official Go SDK on GitHub (`modelcontextprotocol/go-sdk`).
- **C#**: Official C# SDK for .NET.
