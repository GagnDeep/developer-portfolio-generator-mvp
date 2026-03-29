import Database from "better-sqlite3";

const databasePath = process.env.DATABASE_PATH || "./portfolio-cache.db";

const db = new Database(databasePath);

db.exec(`
  CREATE TABLE IF NOT EXISTS portfolio_cache (
    username TEXT PRIMARY KEY,
    payload TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS search_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL,
    searched_at TEXT NOT NULL
  );
`);

const ttlMinutes = Number(process.env.CACHE_TTL_MINUTES || "30");
const ttlMs = ttlMinutes * 60 * 1000;

export function readCachedPortfolio(username: string): string | null {
  const row = db
    .prepare(
      `SELECT payload, updated_at
       FROM portfolio_cache
       WHERE username = ?`
    )
    .get(username.toLowerCase()) as { payload: string; updated_at: string } | undefined;

  if (!row) {
    return null;
  }

  if (Date.now() - new Date(row.updated_at).getTime() > ttlMs) {
    return null;
  }

  return row.payload;
}

export function writeCachedPortfolio(username: string, payload: string) {
  const normalized = username.toLowerCase();
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO portfolio_cache (username, payload, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(username) DO UPDATE SET
       payload = excluded.payload,
       updated_at = excluded.updated_at`
  ).run(normalized, payload, now);

  db.prepare(
    `INSERT INTO search_history (username, searched_at)
     VALUES (?, ?)`
  ).run(normalized, now);
}

export function getRecentSearches(limit = 6): string[] {
  const rows = db
    .prepare(
      `SELECT username, MAX(searched_at) AS searched_at
       FROM search_history
       GROUP BY username
       ORDER BY searched_at DESC
       LIMIT ?`
    )
    .all(limit) as { username: string }[];

  return rows.map((row) => row.username);
}
