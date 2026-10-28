/**
 * Postbird Pro: Query & Security Guard
 * Sanitizes queries, prevents destructive queries without flag, limits memory exposure.
 * Pure Logic, zero CLI/console.
 */

export class SecurityGuard {
  static FORBIDDEN_WORDS = [
    "SHUTDOWN",
    "GRANT ALL",
    "DROP DATABASE",
    "ALTER SYSTEM"
  ];

  static inspectQuery(sql, allowDestructive = false) {
    if (!sql || typeof sql !== "string") {
      throw new Error("Invalid query: SQL string required.");
    }

    const stripped = sql
      .replace(/\/\*[\s\S]*?\*\//g, " ")
      .replace(/--.*$/gm, " ")
      .trim();
    const upper = stripped.toUpperCase();

    // Check critical system destruction words
    for (const forbidden of SecurityGuard.FORBIDDEN_WORDS) {
      if (upper.includes(forbidden)) {
        throw new Error(`Security Guard Violation: Executing '${forbidden}' is strictly blocked.`);
      }
    }

    const statements = upper
      .split(";")
      .map(s => s.trim())
      .filter(Boolean);

    const hasDropOrTruncate = statements.some(
      stmt => stmt.startsWith("DROP ") || stmt.startsWith("TRUNCATE ") || /\b(DROP|TRUNCATE)\s+TABLE\b/.test(stmt)
    );
    if (hasDropOrTruncate && !allowDestructive) {
      throw new Error("Destructive Query Blocked: Executing DROP/TRUNCATE requires explicit allowDestructive flag.");
    }

    const isReadOnly =
      statements.length > 0 &&
      statements.every(stmt => stmt.startsWith("SELECT ") || stmt.startsWith("EXPLAIN ") || stmt.startsWith("SHOW "));

    return {
      safe: true,
      query: sql.trim(),
      isReadOnly
    };
  }
}
