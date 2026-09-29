# SPEC: Postbird Pro (Lightweight Database Studio & SQLite ⇄ Postgres Bridge)
**Status:** In Schmiede (Gang 1 - Architektur & Spezifikation)  
**Standard:** Anti-Carbonara Pure Clean Code & AYA-Protokoll

---

## 1. Vision & Core Value Proposition
Postbird Pro ist die Wiederbelebung und Veredelung des geliebten `Paxa/postbird`-Klassikers:
- **Problem:** Postbird starb an veraltetem `pg`-Driver (kein SCRAM-SHA-256 Auth). DBeaver und DataGrip sind überdimensioniert, schwerfällig und teuer. Entwickler wollen ein blitzschnelles, modernes Tool für Postgres und lokale SQLite-Datenbanken inklusive 1-Klick-Synchronisation.
- **Lösung:** Headless-first Core Engine mit nativem modernem PostgreSQL SCRAM-SHA-256 Support + SQLite Bridge.
- **Anti-Carbonara Doktrin:**
  - `src/core/`: Reine Logik (Connection Pools, Schema Introspection, SQLite ⇄ Postgres Sync, Query Execution, DDL Extraction). 0 `console.log`, 0 `process.exit()`.
  - `src/cli/`: Dünne CLI (`postbird-pro connect`, `inspect`, `sync`, `query`).
  - `src/mcp/`: Nativer JSON-RPC 2.0 MCP-Server für KI-Agenten (`db_inspect_schema`, `db_execute_query`, `db_sync_sqlite_to_pg`).
  - `tests/`: Autarke Unittests & Mock-Tests.

---

## 2. Architektur & Komponenten

### 2.1 `src/core/connection.js`
Verbindungsmanager für PostgreSQL (modernes SCRAM-SHA-256 fähiges Protokoll) und SQLite (`node:sqlite` oder portables File-Handling).

### 2.2 `src/core/schema.js`
Introspektion von Tabellen, Spalten, Datentypen, Indizes, Primary Keys und Foreign Keys.

### 2.3 `src/core/bridge.js`
Die **Killer-Funktion**: Bidirektionaler Schema- und Daten-Konverter:
- SQLite Schema & Daten -> PostgreSQL DDL & DML
- PostgreSQL Schema & Daten -> SQLite DDL & DML
- Automatisches Datentyp-Mapping (`INTEGER PRIMARY KEY` <-> `SERIAL PRIMARY KEY`, `TEXT` <-> `VARCHAR/TEXT`, etc.).

### 2.4 `src/cli/index.js`
Befehle:
- `postbird-pro inspect <connection-string>`
- `postbird-pro query <connection-string> --sql "<query>"`
- `postbird-pro sync --from-sqlite <file.db> --to-pg <connection-string>`
- `postbird-pro export --pg <connection-string> --to-sqlite <file.db>`

### 2.5 `src/mcp/server.js`
Exponierte MCP-Tools:
- `db_inspect_schema`: Liefert vollständigen Schema-Graph (Tabellen, Spalten, Relationen).
- `db_execute_query`: Führt sichere Queries mit Längen- & Injection-Guards aus.
- `db_bridge_sqlite_pg`: Führt 1-Klick Migrationen zwischen SQLite und PostgreSQL durch.
