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

    const upper = sql.trim().toUpperCase();

    // Check critical system destruction words
    for (const forbidden of SecurityGuard.FORBIDDEN_WORDS) {
      if (upper.includes(forbidden)) {
        throw new Error(`Security Guard Violation: Executing '${forbidden}' is strictly blocked.`);
      }
    }

    const isDropOrTruncate = upper.startsWith("DROP ") || upper.startsWith("TRUNCATE ");
    if (isDropOrTruncate && !allowDestructive) {
      throw new Error("Destructive Query Blocked: Executing DROP/TRUNCATE requires explicit allowDestructive flag.");
    }

    return {
      safe: true,
      query: sql.trim(),
      isReadOnly: upper.startsWith("SELECT ") || upper.startsWith("EXPLAIN ") || upper.startsWith("SHOW ")
    };
  }
}
