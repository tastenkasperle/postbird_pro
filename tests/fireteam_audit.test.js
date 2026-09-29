import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { BridgeEngine, SecurityGuard } from "../src/core/index.js";

describe("Fire Team Elite Pen-Test: Postbird Pro (Gang 3 Härtung)", () => {
  test("Vector 1: SQL Injection via malicious table and column names", () => {
    const maliciousColumns = [
      { name: 'id"; DROP TABLE users; --', type: "INTEGER" },
      { name: "normal_col", type: "TEXT" }
    ];

    // BridgeEngine escapes columns with double quotes
    const ddl = BridgeEngine.sqliteToPostgresDDL('victim"; SELECT pg_sleep(10); --', maliciousColumns, []);
    
    // Verifying proper quoting prevents raw SQL execution injection
    assert.match(ddl, /"victim""; SELECT pg_sleep\(10\); --"/);
    assert.match(ddl, /"id""; DROP TABLE users; --"/);
  });

  test("Vector 2: Privilege Escalation & DB takeover attempts", () => {
    const attackPayloads = [
      "ALTER SYSTEM SET shared_preload_libraries = 'evil';",
      "GRANT ALL ON SCHEMA public TO guest;",
      "DROP DATABASE production;",
      "SHUTDOWN IMMEDIATE;"
    ];

    for (const sql of attackPayloads) {
      assert.throws(() => {
        SecurityGuard.inspectQuery(sql, true);
      }, /Security Guard Violation/);
    }
  });

  test("Vector 3: High-concurrency query security audits", () => {
    for (let i = 0; i < 50; i++) {
      const res = SecurityGuard.inspectQuery(`SELECT * FROM products WHERE category_id = ${i};`);
      assert.equal(res.safe, true);
      assert.equal(res.isReadOnly, true);
    }
  });
});
