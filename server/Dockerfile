# ── Etapa base ────────────────────────────────────────────────────────────────
# sql.js es puro WebAssembly — no requiere herramientas de compilación nativa
FROM node:20-alpine AS base

WORKDIR /app

# ── Instalar dependencias ──────────────────────────────────────────────────────
COPY package.json ./
RUN npm install --omit=dev

# ── Copiar código fuente ───────────────────────────────────────────────────────
COPY src/ ./src/

# Directorio para la base de datos (montado como volumen)
RUN mkdir -p /app/data

# ── Runtime ───────────────────────────────────────────────────────────────────
ENV PORT=3000
ENV DB_PATH=/app/data/tweets.db

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:3000/health || exit 1

CMD ["node", "src/index.js"]
