/**
 * index.js — Punto de entrada del microservicio de Tweets
 *
 * Contrato de API : smithy/model/tweets.smithy
 * Spec generado   : smithy/build/smithy/source/openapi/TweetsService.openapi.json
 * Base de datos   : SQLite via sql.js (WebAssembly — sin compilación nativa)
 *
 * El middleware express-openapi-validator valida cada request/response
 * automáticamente contra el OpenAPI spec generado por Smithy.
 */

const path = require("path");
const express = require("express");
const OpenApiValidator = require("express-openapi-validator");
const { initDb } = require("./database");
const tweetsRouter = require("./routes/tweets");

const app = express();
const PORT = process.env.PORT || 3000;

// Ruta al spec OpenAPI generado por `smithy build`.
// OPENAPI_SPEC_PATH puede sobreescribirse via variable de entorno
// (necesario en Docker donde WORKDIR es /app y el spec está en /app/smithy/...)
const OPENAPI_SPEC =
  process.env.OPENAPI_SPEC_PATH ||
  path.resolve(
    __dirname,
    "..", "..",
    "smithy", "build", "smithy", "source", "openapi",
    "TweetsService.openapi.json"
  );

// ── Middleware base ───────────────────────────────────────────────────────────
app.use(express.json());

app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// ── Health-check (antes del validador para no requerir spec) ──────────────────
app.get("/health", (_req, res) =>
  res.json({ status: "ok", service: "tweets-microservice" })
);

// ── Validación automática con el spec generado por Smithy ─────────────────────
// express-openapi-validator v5 usa middleware() en lugar de new OpenApiValidator()
app.use(
  OpenApiValidator.middleware({
    apiSpec: OPENAPI_SPEC,
    validateRequests: true,   // valida body, query params y path params
    validateResponses: false, // no validamos respuestas para no penalizar performance
  })
);

// ── Rutas (montadas después del validador) ────────────────────────────────────
app.use("/tweets", tweetsRouter);

app.use((_req, res) =>
  res.status(404).json({ message: "Ruta no encontrada." })
);

// ── Error handler — captura errores de validación OpenAPI ────────────────────
app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  const message = err.message || "Error interno del servidor.";
  // Los errores 400/422 de validación del spec incluyen err.errors con detalle
  if (err.errors) {
    return res.status(status).json({ message, errors: err.errors });
  }
  console.error(err);
  res.status(status).json({ message });
});

// ── Arranque ──────────────────────────────────────────────────────────────────
async function start() {
  await initDb();
  console.log("✅ Base de datos SQLite lista.");
  app.listen(PORT, () => {
    console.log(`🐦 Tweets Microservice corriendo en http://localhost:${PORT}`);
    console.log(`   Contrato Smithy  : smithy/model/tweets.smithy`);
    console.log(`   OpenAPI spec     : ${OPENAPI_SPEC}`);
    console.log(`   Base de datos    : server/data/tweets.db`);
    console.log(`   Validación       : express-openapi-validator ✔`);
  });
}

start().catch((err) => {
  console.error("Error al iniciar el servidor:", err.message);
  process.exit(1);
});

module.exports = app;

