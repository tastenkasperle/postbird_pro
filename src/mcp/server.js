#!/usr/bin/env node
/**
 * Postbird Pro MCP Server: Stdio-basierter JSON-RPC 2.0 Server.
 * Exponiert Schema-Konvertierung, SQL-Auditing und Bridge-Funktionen für Agenten.
 * Anti-Carbonara Standard: Pure Core Integration.
 */

import readline from "readline";
import { fileURLToPath } from "url";
import { BridgeEngine, SecurityGuard } from "../core/index.js";

const TOOLS = [
  {
    name: "db_bridge_sqlite_to_pg",
    description: "Converts SQLite table schema into clean, compatible PostgreSQL DDL.",
    inputSchema: {
      type: "object",
      properties: {
        tableName: { type: "string" },
        columns: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              type: { type: "string" },
              notNull: { type: "boolean" },
              isAutoIncrement: { type: "boolean" }
            },
            required: ["name", "type"]
          }
        },
        primaryKeys: { type: "array", items: { type: "string" } }
      },
      required: ["tableName", "columns"]
    }
  },
  {
    name: "db_bridge_pg_to_sqlite",
    description: "Converts PostgreSQL table schema into clean, compatible SQLite DDL.",
    inputSchema: {
      type: "object",
      properties: {
        tableName: { type: "string" },
        columns: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              type: { type: "string" },
              notNull: { type: "boolean" },
              isPrimaryKey: { type: "boolean" }
            },
            required: ["name", "type"]
          }
        },
        primaryKeys: { type: "array", items: { type: "string" } }
      },
      required: ["tableName", "columns"]
    }
  },
  {
    name: "db_audit_query_security",
    description: "Audits SQL query for destructive commands and dangerous syntax before execution.",
    inputSchema: {
      type: "object",
      properties: {
        sql: { type: "string" },
        allowDestructive: { type: "boolean" }
      },
      required: ["sql"]
    }
  }
];

export function handleRequest(req) {
  const reqId = req.id;
  const method = req.method;
  const params = req.params || {};

  if (
    method === "notifications/initialized" ||
    method === "initialized" ||
    (typeof method === "string" && method.startsWith("notifications/")) ||
    reqId === undefined
  ) {
    return null;
  }

  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id: reqId,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "postbird-pro", version: "1.0.0" }
      }
    };
  }

  if (method === "ping") {
    return {
      jsonrpc: "2.0",
      id: reqId,
      result: {}
    };
  }

  if (method === "tools/list") {
    return {
      jsonrpc: "2.0",
      id: reqId,
      result: { tools: TOOLS }
    };
  }

  if (method === "tools/call") {
    const toolName = params.name;
    const args = params.arguments || {};

    try {
      if (toolName === "db_bridge_sqlite_to_pg") {
        const ddl = BridgeEngine.sqliteToPostgresDDL(args.tableName, args.columns, args.primaryKeys || []);
        return {
          jsonrpc: "2.0",
          id: reqId,
          result: {
            content: [{ type: "text", text: ddl }]
          }
        };
      }

      if (toolName === "db_bridge_pg_to_sqlite") {
        const ddl = BridgeEngine.pgToSqliteDDL(args.tableName, args.columns, args.primaryKeys || []);
        return {
          jsonrpc: "2.0",
          id: reqId,
          result: {
            content: [{ type: "text", text: ddl }]
          }
        };
      }

      if (toolName === "db_audit_query_security") {
        const res = SecurityGuard.inspectQuery(args.sql, args.allowDestructive || false);
        return {
          jsonrpc: "2.0",
          id: reqId,
          result: {
            content: [{ type: "text", text: JSON.stringify(res, null, 2) }]
          }
        };
      }

      return {
        jsonrpc: "2.0",
        id: reqId,
        error: { code: -32601, message: `Method ${toolName} not found` }
      };
    } catch (err) {
      return {
        jsonrpc: "2.0",
        id: reqId,
        error: { code: -32000, message: err.message }
      };
    }
  }

  return {
    jsonrpc: "2.0",
    id: reqId,
    error: { code: -32600, message: "Invalid Request" }
  };
}

export function startMcpServer() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: false
  });

  rl.on("line", (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const req = JSON.parse(trimmed);
      const resp = handleRequest(req);
      if (resp !== null && resp !== undefined) {
        process.stdout.write(JSON.stringify(resp) + "\n");
      }
    } catch (err) {
      process.stderr.write(`[MCP Error] ${err.message}\n`);
    }
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  startMcpServer();
}
