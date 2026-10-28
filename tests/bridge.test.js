import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { BridgeEngine, SecurityGuard } from "../src/core/index.js";
import { handleRequest } from "../src/mcp/server.js";

describe("Postbird Pro Bridge Engine", () => {
  test("translates SQLite schema to PostgreSQL DDL", () => {
    const columns = [
      { name: "id", type: "INTEGER", isAutoIncrement: true },
      { name: "username", type: "TEXT", notNull: true },
      { name: "balance", type: "REAL", defaultValue: "0.0" }
    ];
    const ddl = BridgeEngine.sqliteToPostgresDDL("accounts", columns, ["id"]);

    assert.match(ddl, /CREATE TABLE IF NOT EXISTS "accounts"/);
    assert.match(ddl, /"id" SERIAL/);
    assert.match(ddl, /"username" TEXT NOT NULL/);
    assert.match(ddl, /"balance" DOUBLE PRECISION DEFAULT 0.0/);
    assert.match(ddl, /PRIMARY KEY \("id"\)/);
  });

  test("translates PostgreSQL schema to SQLite DDL", () => {
    const columns = [
      { name: "id", type: "SERIAL", isPrimaryKey: true, isAutoIncrement: true },
      { name: "meta", type: "JSON" },
      { name: "is_active", type: "BOOLEAN" }
    ];
    const ddl = BridgeEngine.pgToSqliteDDL("settings", columns, ["id"]);

    assert.match(ddl, /CREATE TABLE IF NOT EXISTS "settings"/);
    assert.match(ddl, /"id" INTEGER PRIMARY KEY AUTOINCREMENT/);
    assert.match(ddl, /"meta" TEXT/);
    assert.match(ddl, /"is_active" INTEGER/);
  });

  test("generates safe parametrized INSERT statement", () => {
    const cols = ["name", "email"];
    const rows = [
      { name: "Alice", email: "alice@test.com" },
      { name: "Bob", email: "bob@test.com" }
    ];

    const pgBatch = BridgeEngine.generateInsertBatch("users", cols, rows, "postgres");
    assert.equal(pgBatch.query, 'INSERT INTO "users" ("name", "email") VALUES ($1, $2), ($3, $4);');
    assert.deepEqual(pgBatch.params, ["Alice", "alice@test.com", "Bob", "bob@test.com"]);

    const sqliteBatch = BridgeEngine.generateInsertBatch("users", cols, rows, "sqlite");
    assert.equal(sqliteBatch.query, 'INSERT INTO "users" ("name", "email") VALUES (?, ?), (?, ?);');
  });
});

describe("Postbird Pro Security Guard", () => {
  test("allows safe read-only queries", () => {
    const res = SecurityGuard.inspectQuery("SELECT id, name FROM users WHERE active = true;");
    assert.equal(res.safe, true);
    assert.equal(res.isReadOnly, true);
  });

  test("blocks dangerous system commands", () => {
    assert.throws(() => {
      SecurityGuard.inspectQuery("GRANT ALL PRIVILEGES ON DATABASE prod TO hacker;");
    }, /Security Guard Violation/);

    assert.throws(() => {
      SecurityGuard.inspectQuery("DROP DATABASE production;");
    }, /Security Guard Violation/);
  });

  test("blocks destructive DROP/TRUNCATE without explicit flag", () => {
    assert.throws(() => {
      SecurityGuard.inspectQuery("DROP TABLE users;");
    }, /Destructive Query Blocked/);

    assert.throws(() => {
      SecurityGuard.inspectQuery("SELECT 1; DROP TABLE users;");
    }, /Destructive Query Blocked/);

    const allowed = SecurityGuard.inspectQuery("DROP TABLE users;", true);
    assert.equal(allowed.safe, true);
  });

  test("handles MCP handshake, notifications, and ping", () => {
    const initResp = handleRequest({ jsonrpc: "2.0", id: 1, method: "initialize" });
    assert.equal(initResp.result.serverInfo.name, "postbird-pro");

    const notifResp = handleRequest({ jsonrpc: "2.0", method: "notifications/initialized" });
    assert.equal(notifResp, null);

    const pingResp = handleRequest({ jsonrpc: "2.0", id: 2, method: "ping" });
    assert.deepEqual(pingResp.result, {});
  });
});
