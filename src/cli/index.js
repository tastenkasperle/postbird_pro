#!/usr/bin/env node
/**
 * Postbird Pro CLI: Thin Command Line Interface.
 * Anti-Carbonara Standard: Delegates 100% of logic to src/core.
 */

import { BridgeEngine, SecurityGuard } from "../core/index.js";
import fs from "fs";

function printUsage() {
  process.stdout.write(`
Postbird Pro CLI - Lightweight DB Studio & Bridge

Usage:
  node src/cli/index.js convert-sqlite-to-pg <schema.json>
  node src/cli/index.js convert-pg-to-sqlite <schema.json>
  node src/cli/index.js audit-query "<sql-query>" [--allow-destructive]

Example Schema JSON:
  {
    "tableName": "users",
    "columns": [
      { "name": "id", "type": "INTEGER", "isAutoIncrement": true },
      { "name": "email", "type": "TEXT", "notNull": true }
    ],
    "primaryKeys": ["id"]
  }
\n`);
}

async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === "--help" || command === "-h") {
    printUsage();
    process.exit(0);
  }

  try {
    if (command === "convert-sqlite-to-pg") {
      const filePath = args[1];
      if (!filePath) throw new Error("Missing schema.json file path");
      const raw = fs.readFileSync(filePath, "utf-8");
      const schema = JSON.parse(raw);
      const ddl = BridgeEngine.sqliteToPostgresDDL(schema.tableName, schema.columns, schema.primaryKeys);
      process.stdout.write(ddl + "\n");
      process.exit(0);
    }

    if (command === "convert-pg-to-sqlite") {
      const filePath = args[1];
      if (!filePath) throw new Error("Missing schema.json file path");
      const raw = fs.readFileSync(filePath, "utf-8");
      const schema = JSON.parse(raw);
      const ddl = BridgeEngine.pgToSqliteDDL(schema.tableName, schema.columns, schema.primaryKeys);
      process.stdout.write(ddl + "\n");
      process.exit(0);
    }

    if (command === "audit-query") {
      const sql = args[1];
      const allowDestructive = args.includes("--allow-destructive");
      if (!sql) throw new Error("Missing SQL query string");
      const result = SecurityGuard.inspectQuery(sql, allowDestructive);
      process.stdout.write(JSON.stringify(result, null, 2) + "\n");
      process.exit(0);
    }

    throw new Error(`Unknown command: ${command}`);
  } catch (err) {
    process.stderr.write(`[Error] ${err.message}\n`);
    process.exit(1);
  }
}

main();
