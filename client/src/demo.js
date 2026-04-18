/**
 * demo.js — Demostración completa de las operaciones CRUD
 *
 * Ejecutar con: node src/demo.js
 * (el servidor debe estar corriendo en localhost:3000)
 */

const TweetsClient = require("./TweetsClient");

const client = new TweetsClient({ baseUrl: "http://localhost:3000" });

const sep = (label) =>
  console.log(`\n${"─".repeat(50)}\n🐦 ${label}\n${"─".repeat(50)}`);

async function main() {
  console.log("═".repeat(55));
  console.log("  Demo del Microservicio de Tweets (Smithy + Node.js)");
  console.log("═".repeat(55));

  // ── 1. CREATE ──────────────────────────────────────────────────────────────
  sep("CreateTweet — POST /tweets");
  const { tweet: t1 } = await client.createTweet(
    "user_001",
    "¡Hola mundo desde el microservicio de Tweets! 🚀"
  );
  console.log("Tweet creado:", t1);

  const { tweet: t2 } = await client.createTweet(
    "user_002",
    "Node.js + Smithy = Microservicios potentes 💪"
  );
  console.log("Tweet creado:", t2);

  const { tweet: t3 } = await client.createTweet(
    "user_001",
    "Segundo tweet del user_001. #CloudComputing"
  );
  console.log("Tweet creado:", t3);

  // ── 2. GET by ID ───────────────────────────────────────────────────────────
  sep("GetTweet — GET /tweets/:id");
  const { tweet: fetched } = await client.getTweet(t1.id);
  console.log("Tweet obtenido:", fetched);

  // ── 3. LIST (todos) ────────────────────────────────────────────────────────
  sep("ListTweets — GET /tweets");
  const { tweets: all } = await client.listTweets();
  console.log(`Total de tweets: ${all.length}`);
  all.forEach((t) => console.log(`  [${t.userId}] ${t.message}`));

  // ── 4. LIST (filtrado por userId) ──────────────────────────────────────────
  sep("ListTweets — GET /tweets?userId=user_001");
  const { tweets: byUser } = await client.listTweets("user_001");
  console.log(`Tweets de user_001: ${byUser.length}`);
  byUser.forEach((t) => console.log(`  ${t.message}`));

  // ── 5. UPDATE ──────────────────────────────────────────────────────────────
  sep("UpdateTweet — PUT /tweets/:id");
  const { tweet: updated } = await client.updateTweet(
    t1.id,
    "Tweet actualizado ✏️ — ¡Smithy es genial!"
  );
  console.log("Tweet actualizado:", updated);

  // ── 6. GET (verificar actualización) ──────────────────────────────────────
  sep("GetTweet (post-update) — GET /tweets/:id");
  const { tweet: afterUpdate } = await client.getTweet(t1.id);
  console.log("Tweet tras actualización:", afterUpdate);

  // ── 7. DELETE ──────────────────────────────────────────────────────────────
  sep("DeleteTweet — DELETE /tweets/:id");
  const delResult = await client.deleteTweet(t2.id);
  console.log(delResult.message);

  // ── 8. Verificar error 404 ─────────────────────────────────────────────────
  sep("GetTweet (tweet eliminado) → 404 esperado");
  try {
    await client.getTweet(t2.id);
  } catch (err) {
    console.log(`Error ${err.statusCode}: ${err.message}`);
  }

  // ── 9. LIST final ──────────────────────────────────────────────────────────
  sep("ListTweets final — GET /tweets");
  const { tweets: final } = await client.listTweets();
  console.log(`Tweets restantes: ${final.length}`);
  final.forEach((t) => console.log(`  [${t.id.substring(0, 8)}...] [${t.userId}] ${t.message}`));

  console.log("\n✅ Demo completado exitosamente.\n");
}

main().catch((err) => {
  console.error("❌ Error en la demo:", err.message);
  process.exit(1);
});
