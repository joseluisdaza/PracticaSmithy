/**
 * database.js — SQLite via sql.js (puro JavaScript / WebAssembly)
 *
 * Tabla: tweets
 *   id         TEXT PRIMARY KEY
 *   userId     TEXT NOT NULL
 *   message    TEXT NOT NULL  (max 280 chars)
 *   createdAt  TEXT NOT NULL
 *   updatedAt  TEXT
 *
 * La base de datos se persiste en disco como archivo binario .db.
 * No requiere compilación nativa — funciona con cualquier versión de Node.js.
 */

const initSqlJs = require("sql.js");
const fs = require("fs");
const path = require("path");

const DB_PATH =
  process.env.DB_PATH || path.join(__dirname, "..", "data", "tweets.db");

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

// ── Inicialización sincrónica (envolver en módulo lazy) ───────────────────────
let _db = null;

function getDb() {
  if (_db) return _db;
  throw new Error("Base de datos no inicializada. Llama initDb() primero.");
}

/** Persistir la DB en disco después de cada escritura */
function persist() {
  const data = _db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

/** Inicializar la base de datos (async) */
async function initDb() {
  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    _db = new SQL.Database(fileBuffer);
  } else {
    _db = new SQL.Database();
  }

  _db.run(`
    CREATE TABLE IF NOT EXISTS tweets (
      id        TEXT PRIMARY KEY,
      userId    TEXT NOT NULL,
      message   TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT
    );
  `);
  persist();

  return _db;
}

// ─── Helpers internos ────────────────────────────────────────────────────────

function rowsToObjects(result) {
  if (!result || result.length === 0) return [];
  const { columns, values } = result[0];
  return values.map((row) =>
    Object.fromEntries(columns.map((col, i) => [col, row[i]]))
  );
}

// ─── Repositorio ─────────────────────────────────────────────────────────────

const tweetRepo = {
  create(tweet) {
    const db = getDb();
    db.run(
      `INSERT INTO tweets (id, userId, message, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?)`,
      [tweet.id, tweet.userId, tweet.message, tweet.createdAt, tweet.updatedAt]
    );
    persist();
    return tweet;
  },

  findById(id) {
    const db = getDb();
    const res = db.exec("SELECT * FROM tweets WHERE id = ?", [id]);
    const rows = rowsToObjects(res);
    return rows.length > 0 ? rows[0] : null;
  },

  findAll(userId) {
    const db = getDb();
    let res;
    if (userId) {
      res = db.exec(
        "SELECT * FROM tweets WHERE userId = ? ORDER BY createdAt DESC",
        [userId]
      );
    } else {
      res = db.exec("SELECT * FROM tweets ORDER BY createdAt DESC");
    }
    return rowsToObjects(res);
  },

  update(id, message, updatedAt) {
    const db = getDb();
    db.run("UPDATE tweets SET message = ?, updatedAt = ? WHERE id = ?", [
      message,
      updatedAt,
      id,
    ]);
    persist();
    return this.findById(id);
  },

  delete(id) {
    const db = getDb();
    // Verificar si existe antes
    const existing = this.findById(id);
    if (!existing) return false;
    db.run("DELETE FROM tweets WHERE id = ?", [id]);
    persist();
    return true;
  },
};

module.exports = { initDb, tweetRepo };

