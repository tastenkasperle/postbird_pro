# 🐦 Postbird Pro (`postbird-pro`)

[![npm version](https://img.shields.io/npm/v/postbird-pro.svg)](https://www.npmjs.com/package/postbird-pro)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)]()
[![MCP Compatible](https://img.shields.io/badge/MCP-JSON--RPC%202.0-purple.svg)]()

**Lightweight Database Studio & Bidirectional SQLite ⇄ PostgreSQL Bridge with Native MCP Server.**

Inspired by the classic `Paxa/postbird`, **Postbird Pro** is a modern, zero-dependency ESM engine built for developers and autonomous AI agents. It converts table schemas cleanly between SQLite and PostgreSQL and guards every SQL query against destructive operations before execution.

---

## ✨ Features

- **Zero External Dependencies:** Pure ECMAScript (ESM) running natively on Node.js 20+.
- **Bidirectional Schema Bridge:** Clean DDL translation between SQLite and PostgreSQL (`INTEGER PRIMARY KEY AUTOINCREMENT` ⇄ `SERIAL PRIMARY KEY`, type mapping, constraints, composite primary keys).
- **Built-in `SecurityGuard`:** Audits SQL queries for destructive statements (`DROP`, `TRUNCATE`, `DELETE` without `WHERE`, `ALTER`, etc.) and dangerous syntax before they touch a database.
- **Native Stdio MCP Server:** Ready for Claude Desktop, Cursor, Windsurf, and Antigravity via JSON-RPC 2.0.
- **Standalone CLI:** Fast headless execution for CI/CD and local migration pipelines.

---

## 🚀 Quick Start

### Install via npm

```bash
npm install -g postbird-pro
# or run directly via npx
npx postbird-pro --help
```

### Start as MCP Server

```bash
npx postbird-mcp
# or
node src/mcp/server.js
```

### Claude Desktop / Cursor / Antigravity Config

```json
{
  "mcpServers": {
    "postbird-pro": {
      "command": "npx",
      "args": ["-y", "postbird-mcp"]
    }
  }
}
```

---

## 🛠️ Exposed MCP Tools

| Tool | Description |
|---|---|
| `db_bridge_sqlite_to_pg` | Converts a SQLite table schema (`tableName`, `columns`, `primaryKeys`) into clean, compatible PostgreSQL DDL. |
| `db_bridge_pg_to_sqlite` | Converts a PostgreSQL table schema (`tableName`, `columns`, `primaryKeys`) into clean, compatible SQLite DDL. |
| `db_audit_query_security` | Audits an SQL query for destructive commands and dangerous syntax before execution (`sql`, `allowDestructive`). |

---

## 🧪 Testing

```bash
npm test
```

---

## 📄 License

MIT © [tastenkasperle / Diamantenschmiede](https://github.com/tastenkasperle)
