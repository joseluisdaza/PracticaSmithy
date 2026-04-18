# ── Etapa base ────────────────────────────────────────────────────────────────
# sql.js es puro WebAssembly — no requiere herramientas de compilación nativa
# Contexto de build: raíz del proyecto (docker-compose context: .)
FROM node:20-alpine AS base

WORKDIR /app

# ── Instalar dependencias ──────────────────────────────────────────────────────
COPY server/package.json ./
RUN npm install --omit=dev

# ── Copiar código fuente del servidor ─────────────────────────────────────────
COPY server/src/ ./src/

# ── Copiar el spec OpenAPI generado por `smithy build` ────────────────────────
# Requerido en runtime por express-openapi-validator
COPY smithy/build/smithy/source/openapi/ ./smithy/build/smithy/source/openapi/

# Directorio para la base de datos (montado como volumen)
RUN mkdir -p /app/data

# ── Runtime ───────────────────────────────────────────────────────────────────
ENV PORT=3000
ENV DB_PATH=/app/data/tweets.db
ENV OPENAPI_SPEC_PATH=/app/smithy/build/smithy/source/openapi/TweetsService.openapi.json

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:3000/health || exit 1

CMD ["node", "src/index.js"]
