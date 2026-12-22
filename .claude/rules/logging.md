# Logging Rules

## Backend
- Fastify's built-in pino logger. JSON in production and `pino-pretty` only in local dev (dev dependency, optional).
- A request ID per request (`genReqId`, honouring an incoming `x-request-id`), returned in the `x-request-id` header and included in every log line.
- `redact`: `req.headers.authorization`, `*.password`, `*.accessToken`, `*.refreshToken`, `*.token`.
- Levels: `error` (5xx, failed jobs), `warn` (suspicious events: repeated auth failures, repeated conflicting clock actions), `info` (lifecycle, business events: clocked in/out, break started/ended, entry corrected/approved, report exported), `debug` (dev).
- Never log: passwords, tokens, signed URLs, full request bodies of auth routes.

## Mobile & Dashboard
- No `console.log` in committed code except through a `logger` wrapper that's silent in production builds.
- Never log tokens, SecureStore values or full API responses with personal data.
