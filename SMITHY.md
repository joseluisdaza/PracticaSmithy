# Smithy — Modelo y su integración con el servidor Node.js

## ¿Qué es Smithy?

Smithy es un **lenguaje de definición de interfaces (IDL)** creado por AWS para describir servicios web de forma independiente del lenguaje de programación. Funciona como un "contrato" que define:

- Qué operaciones expone el servicio
- Qué datos recibe y devuelve cada operación
- Qué errores puede ocurrir
- Cómo se mapea cada operación a HTTP

A partir de ese contrato, Smithy puede **generar artefactos** como specs OpenAPI, SDKs de cliente, documentación, etc.

---

## Estructura del proyecto

```
smithy/
├── model/
│   └── tweets.smithy        ← Código fuente del contrato (IDL)
├── smithy-build.json        ← Configuración del compilador
└── build/                   ← Output generado (ignorado en git)
    └── smithy/source/
        └── openapi/
            └── TweetsService.openapi.json  ← Spec generado
```

---

## El archivo `tweets.smithy` explicado

### 1. Versión y namespace

```smithy
$version: "2"
namespace com.twitter.tweets
```

- `$version: "2"` indica que usa la sintaxis de **Smithy v2**.
- `namespace` es como un paquete Java: agrupa todos los tipos del modelo bajo `com.twitter.tweets`. Cada shape se referencia como `com.twitter.tweets#Tweet`, `com.twitter.tweets#CreateTweet`, etc.

---

### 2. Definición del servicio

```smithy
@restJson1
@title("Tweets Microservice")
service TweetsService {
    version: "2024-01-01"
    operations: [
        CreateTweet, GetTweet, UpdateTweet, DeleteTweet, ListTweets
    ]
}
```

| Elemento | Significado |
|---|---|
| `@restJson1` | Protocolo de transporte: REST con cuerpos JSON (protocolo de AWS SDK v3) |
| `@title` | Nombre legible del servicio, aparece en el OpenAPI spec generado |
| `version` | Versión del contrato, no del código |
| `operations` | Lista exhaustiva de todas las operaciones que expone el servicio |

---

### 3. El shape `Tweet` (entidad principal)

```smithy
structure Tweet {
    @required id:        String
    @required userId:    String
    @required message:   String
    @required createdAt: String
              updatedAt: String
}
```

- `structure` es el equivalente a un objeto/clase en Smithy.
- `@required` indica que el campo **siempre** estará presente en la respuesta. El spec OpenAPI lo traduce a `"required": ["id", "userId", "message", "createdAt"]`.
- `updatedAt` sin `@required` es **opcional** — puede ser `null`.

---

### 4. Traits de validación: `@length`

```smithy
structure CreateTweetInput {
    @required userId: String

    @required
    @length(min: 1, max: 280)
    message: String
}
```

`@length` es un **trait de constraint** de Smithy. Al compilar, se traduce al spec OpenAPI como:

```json
"message": {
  "type": "string",
  "minLength": 1,
  "maxLength": 280
}
```

Esto es lo que `express-openapi-validator` lee en runtime para rechazar automáticamente mensajes fuera del rango.

---

### 5. Traits de binding HTTP

Smithy usa traits específicos para mapear cada campo a su posición en el request HTTP:

| Trait | Dónde va el campo | Ejemplo |
|---|---|---|
| `@httpLabel` | En el path URI | `GET /tweets/{id}` |
| `@httpQuery("x")` | En la query string | `GET /tweets?userId=u1` |
| *(sin trait)* | En el body JSON | `POST /tweets { "message": "..." }` |

```smithy
structure GetTweetInput {
    @required
    @httpLabel        // → /tweets/{id}
    id: String
}

structure ListTweetsInput {
    @httpQuery("userId")   // → /tweets?userId=...
    userId: String
}
```

---

### 6. Definición de operaciones

```smithy
@http(method: "POST", uri: "/tweets", code: 201)
operation CreateTweet {
    input:  CreateTweetInput
    output: CreateTweetOutput
    errors: [ValidationError]
}

@readonly
@http(method: "GET", uri: "/tweets/{id}", code: 200)
operation GetTweet {
    input:  GetTweetInput
    output: GetTweetOutput
    errors: [TweetNotFound]
}
```

Cada operación declara:
- **`@http`**: método HTTP, URI y código de éxito
- **`input`/`output`**: shapes tipadas de entrada y salida
- **`errors`**: errores posibles con sus códigos HTTP propios
- **`@readonly`**: semántica de solo lectura (equivalente a GET seguro)
- **`@idempotent`**: la operación puede repetirse sin efectos adicionales (PUT, DELETE)

---

### 7. Definición de errores

```smithy
@error("client")
@httpError(404)
structure TweetNotFound {
    @required message: String
}

@error("client")
@httpError(400)
structure ValidationError {
    @required message: String
}
```

- `@error("client")` clasifica el error como error del cliente (4xx). Existe también `@error("server")` para errores 5xx.
- `@httpError(404)` fija el código HTTP de la respuesta de error.
- Smithy los traduce en el OpenAPI spec como respuestas adicionales en cada operación que los declara.

---

## El archivo `smithy-build.json` explicado

```json
{
  "version": "1.0",
  "sources": ["model"],
  "maven": {
    "dependencies": [
      "software.amazon.smithy:smithy-model:1.47.0",
      "software.amazon.smithy:smithy-aws-traits:1.47.0",
      "software.amazon.smithy:smithy-validation-model:1.47.0",
      "software.amazon.smithy:smithy-openapi:1.47.0"
    ]
  },
  "plugins": {
    "openapi": {
      "service": "com.twitter.tweets#TweetsService",
      "protocol": "aws.protocols#restJson1",
      "disableIntegrityCheck": true
    }
  }
}
```

| Campo | Significado |
|---|---|
| `sources` | Directorio donde buscar los archivos `.smithy` |
| `maven.dependencies` | Librerías Java que el compilador descarga para procesar el modelo |
| `smithy-aws-traits` | Necesario porque el modelo usa `@restJson1` (protocolo AWS) |
| `smithy-openapi` | Plugin que genera el spec OpenAPI 3.0 a partir del modelo |
| `plugins.openapi.service` | Qué servicio del modelo compilar (namespace#NombreServicio) |
| `plugins.openapi.protocol` | Protocolo HTTP a usar para la traducción a OpenAPI |
| `disableIntegrityCheck` | Suprime warnings de integridad no relevantes para este ejercicio |

### Ejecutar el compilador

```bash
cd smithy
smithy build
# Output: smithy/build/smithy/source/openapi/TweetsService.openapi.json
```

---

## Cómo se integra el spec generado con el servidor Node.js

El flujo completo de un request atraviesa estas capas:

```
Request HTTP entrante
        │
        ▼
┌─────────────────────────────────────────┐
│  express.json()                         │  Parsea el body JSON
└─────────────────────────────────────────┘
        │
        ▼
┌─────────────────────────────────────────┐
│  express-openapi-validator              │  ← Lee TweetsService.openapi.json
│  (generado por smithy build)            │    Valida: campos required,
│                                         │    tipos, minLength, maxLength,
│                                         │    Content-Type, rutas definidas
└─────────────────────────────────────────┘
        │                │
    válido           inválido → 400/415 { message, errors: [...] }
        │
        ▼
┌─────────────────────────────────────────┐
│  routes/tweets.js                       │  Lógica de negocio:
│                                         │  busca en DB, crea UUID,
│                                         │  devuelve 201/200/404
└─────────────────────────────────────────┘
        │
        ▼
┌─────────────────────────────────────────┐
│  database.js (sql.js / SQLite)          │  Persiste en server/data/tweets.db
└─────────────────────────────────────────┘
```

### Cómo se carga el spec en `index.js`

```js
const OPENAPI_SPEC = path.resolve(
  __dirname, "..", "..",
  "smithy", "build", "smithy", "source", "openapi",
  "TweetsService.openapi.json"   // ← generado por `smithy build`
);

app.use(
  OpenApiValidator.middleware({
    apiSpec: OPENAPI_SPEC,
    validateRequests: true,   // valida cada request entrante
    validateResponses: false,
  })
);
```

El middleware lee el archivo en el arranque del servidor. Si el archivo no existe (porque no se ejecutó `smithy build`), el servidor no arranca.

---

## Tabla de correspondencia: Smithy → OpenAPI → Node.js

| Definición en Smithy | Se convierte en OpenAPI | Se implementa en Node.js |
|---|---|---|
| `@http(method: "POST", uri: "/tweets", code: 201)` | `paths./tweets.post` con `responses.201` | `router.post("/", ...)` |
| `@required userId: String` | `"required": ["userId"]` | Validado automáticamente por el middleware |
| `@length(min:1, max:280) message` | `"minLength": 1, "maxLength": 280` | Validado automáticamente por el middleware |
| `@httpLabel id` | `parameters[in: path, name: id]` | `req.params.id` |
| `@httpQuery("userId")` | `parameters[in: query, name: userId]` | `req.query.userId` |
| `@httpError(404) TweetNotFound` | `responses.404` en GetTweet, UpdateTweet, DeleteTweet | `res.status(404).json(...)` |
| `@error("client") ValidationError` | `responses.400` en CreateTweet, UpdateTweet | Devuelto por el validador o el handler |

---

## Resumen del ciclo de vida

```
tweets.smithy          →  smithy build  →  TweetsService.openapi.json
(contrato fuente IDL)     (compilador)     (spec OpenAPI 3.0)
                                                    │
                                    express-openapi-validator
                                    (middleware en index.js)
                                                    │
                                          routes/tweets.js
                                          (lógica de negocio)
                                                    │
                                            database.js
                                         (SQLite / sql.js)
```

El modelo Smithy es la **única fuente de verdad**. Cualquier cambio en el contrato (nuevo campo, nueva operación, nueva restricción) se realiza en `tweets.smithy`, se recompila con `smithy build`, y el servidor lo adopta automáticamente en el siguiente arranque sin modificar código de la aplicación.

