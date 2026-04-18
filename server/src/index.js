/**
 * index.js — Punto de entrada del microservicio de Tweets
 *
 * Contrato de API definido en: smithy/model/tweets.smithy
 * Base de datos: SQLite via sql.js (puro JS — sin compilación nativa)
 */

const express = require("express");
const { initDb } = require("./database");
const tweetsRouter = require("./routes/tweets");

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(express.json());

app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// ── Rutas ─────────────────────────────────────────────────────────────────────
app.use("/tweets", tweetsRouter);

app.get("/health", (_req, res) =>
  res.json({ status: "ok", service: "tweets-microservice" })
);

app.use((_req, res) => res.status(404).json({ message: "Ruta no encontrada." }));

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: "Error interno del servidor." });
});

// ── Arranque (esperar DB antes de escuchar) ───────────────────────────────────
async function start() {
  await initDb();
  console.log("✅ Base de datos SQLite lista.");

  app.listen(PORT, () => {
    console.log(`🐦 Tweets Microservice corriendo en http://localhost:${PORT}`);
    console.log(`   Contrato Smithy : smithy/model/tweets.smithy`);
    console.log(`   Base de datos   : server/data/tweets.db`);
  });
}

start().catch((err) => {
  console.error("Error al iniciar el servidor:", err);
  process.exit(1);
});

module.exports = app;

