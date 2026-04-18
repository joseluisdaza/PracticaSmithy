/**
 * TweetsClient.js
 *
 * Cliente para el microservicio de Tweets.
 * Mapea exactamente las operaciones definidas en el modelo Smithy:
 *
 *   CreateTweet  → POST   /tweets
 *   GetTweet     → GET    /tweets/:id
 *   UpdateTweet  → PUT    /tweets/:id
 *   DeleteTweet  → DELETE /tweets/:id
 *   ListTweets   → GET    /tweets?userId=xxx
 */

const fetch = require("node-fetch");

class TweetsClient {
  /**
   * @param {object} config
   * @param {string} config.baseUrl  URL base del servidor, ej. "http://localhost:3000"
   */
  constructor({ baseUrl = "http://localhost:3000" } = {}) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
  }

  // ── Helpers privados ────────────────────────────────────────────────────────

  async _request(method, path, body) {
    const url = `${this.baseUrl}${path}`;
    const options = {
      method,
      headers: { "Content-Type": "application/json" },
    };
    if (body) options.body = JSON.stringify(body);

    const res = await fetch(url, options);
    const data = await res.json();

    if (!res.ok) {
      const err = new Error(data.message || "Error en la solicitud");
      err.statusCode = res.status;
      err.response = data;
      throw err;
    }
    return data;
  }

  // ── Operaciones Smithy ──────────────────────────────────────────────────────

  /**
   * CreateTweet — POST /tweets
   * @param {string} userId
   * @param {string} message  (máx 280 chars)
   * @returns {Promise<{tweet: object}>}
   */
  createTweet(userId, message) {
    return this._request("POST", "/tweets", { userId, message });
  }

  /**
   * GetTweet — GET /tweets/:id
   * @param {string} id
   * @returns {Promise<{tweet: object}>}
   */
  getTweet(id) {
    return this._request("GET", `/tweets/${id}`);
  }

  /**
   * UpdateTweet — PUT /tweets/:id
   * @param {string} id
   * @param {string} message
   * @returns {Promise<{tweet: object}>}
   */
  updateTweet(id, message) {
    return this._request("PUT", `/tweets/${id}`, { message });
  }

  /**
   * DeleteTweet — DELETE /tweets/:id
   * @param {string} id
   * @returns {Promise<{message: string}>}
   */
  deleteTweet(id) {
    return this._request("DELETE", `/tweets/${id}`);
  }

  /**
   * ListTweets — GET /tweets[?userId=xxx]
   * @param {string} [userId]
   * @returns {Promise<{tweets: object[]}>}
   */
  listTweets(userId) {
    const qs = userId ? `?userId=${encodeURIComponent(userId)}` : "";
    return this._request("GET", `/tweets${qs}`);
  }
}

module.exports = TweetsClient;
