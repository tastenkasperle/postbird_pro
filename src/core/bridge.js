/**
 * Postbird Pro: Core Bridge & Schema Engine
 * Pure Logic, zero CLI/console dependencies, 100% portable.
 * Converts schemas and rows bidirectionally between SQLite and PostgreSQL.
 */

export class BridgeEngine {
  static escapeIdentifier(identifier) {
    if (typeof identifier !== "string") return '""';
    return `"${identifier.replace(/"/g, '""')}"`;
  }

  /**
   * Translates SQLite table definition to PostgreSQL DDL
   */
  static sqliteToPostgresDDL(tableName, columns, primaryKeys = []) {
    if (!tableName || !Array.isArray(columns) || columns.length === 0) {
      throw new Error("Invalid table definition: tableName and non-empty columns required.");
    }

    const colDefs = columns.map(col => {
      const type = BridgeEngine.mapTypeSqliteToPg(col.type, col.isAutoIncrement);
      let def = `  ${BridgeEngine.escapeIdentifier(col.name)} ${type}`;
      if (col.notNull) def += " NOT NULL";
      if (col.defaultValue !== undefined && col.defaultValue !== null) {
        def += ` DEFAULT ${col.defaultValue}`;
      }
      return def;
    });

    if (primaryKeys.length > 0) {
      const pkCols = primaryKeys.map(k => BridgeEngine.escapeIdentifier(k)).join(", ");
      colDefs.push(`  PRIMARY KEY (${pkCols})`);
    }

    return `CREATE TABLE IF NOT EXISTS ${BridgeEngine.escapeIdentifier(tableName)} (\n${colDefs.join(",\n")}\n);`;
  }

  /**
   * Translates PostgreSQL table definition to SQLite DDL
   */
  static pgToSqliteDDL(tableName, columns, primaryKeys = []) {
    if (!tableName || !Array.isArray(columns) || columns.length === 0) {
      throw new Error("Invalid table definition: tableName and non-empty columns required.");
    }

    const colDefs = columns.map(col => {
      const type = BridgeEngine.mapTypePgToSqlite(col.type);
      let def = `  ${BridgeEngine.escapeIdentifier(col.name)} ${type}`;
      if (col.isPrimaryKey && primaryKeys.length <= 1) {
        def += " PRIMARY KEY";
        if (col.isAutoIncrement || type === "INTEGER") {
          def += " AUTOINCREMENT";
        }
      } else {
        if (col.notNull) def += " NOT NULL";
        if (col.defaultValue !== undefined && col.defaultValue !== null) {
          def += ` DEFAULT ${col.defaultValue}`;
        }
      }
      return def;
    });

    if (primaryKeys.length > 1) {
      const pkCols = primaryKeys.map(k => BridgeEngine.escapeIdentifier(k)).join(", ");
      colDefs.push(`  PRIMARY KEY (${pkCols})`);
    }

    return `CREATE TABLE IF NOT EXISTS ${BridgeEngine.escapeIdentifier(tableName)} (\n${colDefs.join(",\n")}\n);`;
  }

  static mapTypeSqliteToPg(sqliteType, isAutoIncrement = false) {
    const t = (sqliteType || "").toUpperCase();
    if (isAutoIncrement) return "SERIAL";
    if (t.includes("INT")) return "INTEGER";
    if (t.includes("CHAR") || t.includes("TEXT") || t.includes("CLOB")) return "TEXT";
    if (t.includes("REAL") || t.includes("FLOA") || t.includes("DOUB")) return "DOUBLE PRECISION";
    if (t.includes("BLOB")) return "BYTEA";
    if (t.includes("BOOL")) return "BOOLEAN";
    return "TEXT";
  }

  static mapTypePgToSqlite(pgType) {
    const t = (pgType || "").toUpperCase();
    if (t.includes("SERIAL") || t.includes("INT")) return "INTEGER";
    if (t.includes("CHAR") || t.includes("TEXT") || t.includes("JSON") || t.includes("UUID")) return "TEXT";
    if (t.includes("FLOAT") || t.includes("DOUBLE") || t.includes("NUMERIC") || t.includes("DECIMAL")) return "REAL";
    if (t.includes("BYTEA")) return "BLOB";
    if (t.includes("BOOL")) return "INTEGER";
    return "TEXT";
  }

  /**
   * Generates safe parametrized INSERT statement for batches
   */
  static generateInsertBatch(tableName, columns, rows, targetDialect = "postgres") {
    if (!rows || rows.length === 0) return { query: "", params: [] };

    const colNames = columns.map(c => BridgeEngine.escapeIdentifier(c)).join(", ");
    const params = [];
    const valuePlaceholders = [];

    rows.forEach((row) => {
      const rowPlaceholders = columns.map((col) => {
        params.push(row[col]);
        if (targetDialect === "postgres") {
          return `$${params.length}`;
        } else {
          return "?";
        }
      });
      valuePlaceholders.push(`(${rowPlaceholders.join(", ")})`);
    });

    const query = `INSERT INTO ${BridgeEngine.escapeIdentifier(tableName)} (${colNames}) VALUES ${valuePlaceholders.join(", ")};`;
    return { query, params };
  }
}
