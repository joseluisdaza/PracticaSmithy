/**
 * routes/tweets.js
 *
 * Rutas REST que implementan el contrato definido en el modelo Smithy:
 *
 *  POST   /tweets          → CreateTweet
 *  GET    /tweets          → ListTweets   (query: ?userId=xxx)
 *  GET    /tweets/:id      → GetTweet
 *  PUT    /tweets/:id      → UpdateTweet
 *  DELETE /tweets/:id      → DeleteTweet
 */

const express = require("express");
const { v4: uuidv4 } = require("uuid");
const { tweetRepo } = require("../database");

const router = express.Router();

// ── POST /tweets ─────────────────────────────────────────────────────────────
// CreateTweet — Smithy: CreateTweetInput { userId, message }
router.post("/", (req, res) => {
  const { userId, message } = req.body;

  if (!userId || !message) {
    return res.status(400).json({ message: "userId y message son requeridos." });
  }
  if (message.length > 280) {
    return res
      .status(400)
      .json({ message: "El mensaje no puede superar los 280 caracteres." });
  }

  const tweet = {
    id: uuidv4(),
    userId,
    message,
    createdAt: new Date().toISOString(),
    updatedAt: null,
  };

  tweetRepo.create(tweet);
  return res.status(201).json({ tweet });
});

// ── GET /tweets ───────────────────────────────────────────────────────────────
// ListTweets — Smithy: ListTweetsInput { userId? }
router.get("/", (req, res) => {
  const { userId } = req.query;
  const tweets = tweetRepo.findAll(userId || null);
  return res.status(200).json({ tweets });
});

// ── GET /tweets/:id ──────────────────────────────────────────────────────────
// GetTweet — Smithy: GetTweetInput { id }
router.get("/:id", (req, res) => {
  const tweet = tweetRepo.findById(req.params.id);
  if (!tweet) {
    return res.status(404).json({ message: `Tweet '${req.params.id}' no encontrado.` });
  }
  return res.status(200).json({ tweet });
});

// ── PUT /tweets/:id ──────────────────────────────────────────────────────────
// UpdateTweet — Smithy: UpdateTweetInput { id, message }
router.put("/:id", (req, res) => {
  const { message } = req.body;

  if (!message) {
    return res.status(400).json({ message: "El campo message es requerido." });
  }
  if (message.length > 280) {
    return res
      .status(400)
      .json({ message: "El mensaje no puede superar los 280 caracteres." });
  }

  const existing = tweetRepo.findById(req.params.id);
  if (!existing) {
    return res.status(404).json({ message: `Tweet '${req.params.id}' no encontrado.` });
  }

  const tweet = tweetRepo.update(
    req.params.id,
    message,
    new Date().toISOString()
  );
  return res.status(200).json({ tweet });
});

// ── DELETE /tweets/:id ───────────────────────────────────────────────────────
// DeleteTweet — Smithy: DeleteTweetInput { id }
router.delete("/:id", (req, res) => {
  const deleted = tweetRepo.delete(req.params.id);
  if (!deleted) {
    return res.status(404).json({ message: `Tweet '${req.params.id}' no encontrado.` });
  }
  return res.status(200).json({ message: `Tweet '${req.params.id}' eliminado correctamente.` });
});

module.exports = router;
