$version: "2"

namespace com.twitter.tweets

use aws.protocols#restJson1

/// Microservicio de Tweets — CRUD completo
@restJson1
@title("Tweets Microservice")
service TweetsService {
    version: "2024-01-01"
    operations: [
        CreateTweet
        GetTweet
        UpdateTweet
        DeleteTweet
        ListTweets
    ]
}

// ─── Estructuras ────────────────────────────────────────────────────────────

/// Representa un Tweet en el sistema
structure Tweet {
    @required
    id: String

    @required
    userId: String

    @required
    message: String

    @required
    createdAt: String

    updatedAt: String
}

/// Payload para crear un Tweet
structure CreateTweetInput {
    @required
    userId: String

    @required
    @length(min: 1, max: 280)
    message: String
}

structure CreateTweetOutput {
    @required
    tweet: Tweet
}

/// Payload para obtener un Tweet por ID
structure GetTweetInput {
    @required
    @httpLabel
    id: String
}

structure GetTweetOutput {
    @required
    tweet: Tweet
}

/// Payload para actualizar un Tweet
structure UpdateTweetInput {
    @required
    @httpLabel
    id: String

    @required
    @length(min: 1, max: 280)
    message: String
}

structure UpdateTweetOutput {
    @required
    tweet: Tweet
}

/// Payload para eliminar un Tweet
structure DeleteTweetInput {
    @required
    @httpLabel
    id: String
}

structure DeleteTweetOutput {
    @required
    message: String
}

/// Listar todos los tweets (opcionalmente filtrar por userId)
structure ListTweetsInput {
    @httpQuery("userId")
    userId: String
}

structure ListTweetsOutput {
    @required
    tweets: TweetList
}

list TweetList {
    member: Tweet
}

// ─── Operaciones ────────────────────────────────────────────────────────────

@http(method: "POST", uri: "/tweets", code: 201)
operation CreateTweet {
    input: CreateTweetInput
    output: CreateTweetOutput
    errors: [ValidationError]
}

@readonly
@http(method: "GET", uri: "/tweets/{id}", code: 200)
operation GetTweet {
    input: GetTweetInput
    output: GetTweetOutput
    errors: [TweetNotFound]
}

@idempotent
@http(method: "PUT", uri: "/tweets/{id}", code: 200)
operation UpdateTweet {
    input: UpdateTweetInput
    output: UpdateTweetOutput
    errors: [TweetNotFound, ValidationError]
}

@idempotent
@http(method: "DELETE", uri: "/tweets/{id}", code: 200)
operation DeleteTweet {
    input: DeleteTweetInput
    output: DeleteTweetOutput
    errors: [TweetNotFound]
}

@readonly
@http(method: "GET", uri: "/tweets", code: 200)
operation ListTweets {
    input: ListTweetsInput
    output: ListTweetsOutput
}

// ─── Errores ────────────────────────────────────────────────────────────────

@error("client")
@httpError(404)
structure TweetNotFound {
    @required
    message: String
}

@error("client")
@httpError(400)
structure ValidationError {
    @required
    message: String
}
