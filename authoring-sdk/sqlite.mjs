// One database per policy scope. Each version is an immutable recovery point.
export function sqliteStore(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS authoring (
    version INTEGER PRIMARY KEY AUTOINCREMENT, operation TEXT NOT NULL, request TEXT NOT NULL, state TEXT NOT NULL
  )`);
  const latest = db.prepare(`SELECT seq, state FROM sqlite_sequence LEFT JOIN authoring ON version = seq WHERE name = 'authoring'`);
  const receipt = db.prepare('SELECT version, request, state FROM authoring WHERE operation = ? ORDER BY version DESC LIMIT 1');
  const append = db.prepare(`INSERT INTO authoring
    SELECT ?, ?, ?, ? WHERE ? = coalesce((SELECT seq + 1 FROM sqlite_sequence WHERE name = 'authoring'), 1)
    AND NOT EXISTS (SELECT 1 FROM sqlite_sequence LEFT JOIN authoring ON version = seq
      WHERE name = 'authoring' AND version IS NULL)
    AND NOT EXISTS (SELECT 1 FROM authoring WHERE operation = ? AND request <> ?)`);
  return {
    read() {
      const row = latest.get();
      if (!row) return null;
      const value = JSON.parse(row.state);
      if (value?.version !== row.seq) throw new Error('Missing authoring checkpoint');
      return value;
    },
    receipt(id) {
      const row = receipt.get(id);
      if (!row) return undefined;
      const value = JSON.parse(row.state);
      if (value?.version !== row.version || value.operationId !== id || value.request !== row.request)
        throw new Error('Invalid authoring receipt');
      return { request: row.request, phase: value.phase };
    },
    async append(next, verify) {
      await verify();
      return append.run(next.version, next.operationId, next.request, JSON.stringify(next),
        next.version, next.operationId, next.request).changes === 1;
    },
  };
}
