# Email OTP workflow

Redis owns challenges, attempts and resend limits. PostgreSQL owns the user and sessions. The code
is consumed **before** the account update; if that update fails, request a fresh code.

## Use cases

These public `POST` routes are under `/api/v1`. An active tenant must resolve from `x-tenant-id`,
`x-tenant-slug` or the subdomain, not from a request body field.

| Use case | Request | Result |
| --- | --- | --- |
| Tenant customer registration | `/auth/register` | Creates the customer, then requests `EMAIL_VERIFICATION` best effort. Registration still succeeds with `resendCooldownSeconds` if storage or delivery fails. |
| Email verification or resend | `/auth/email-otp/request` with `EMAIL_VERIFICATION`; then `/auth/email-otp/verify` with email, purpose and code | Sets `emailVerified` and returns `{ verified: true }`. It does not issue login tokens. |
| Password recovery | `/auth/email-otp/request` with `PASSWORD_RESET`; then `/auth/password-reset/confirm` with email, code and `newPassword` | Replaces the password hash, clears `jti` and increments `tokenVersion` in one user update, revoking existing access and refresh tokens. Returns `{ success: true }`. |

The [request DTO](dto/request-otp.dto.ts) also accepts `SENSITIVE_ACTION`: a code can be sent, but
no action consumes it. [AuthService](../auth/auth.service.ts) rejects it at `/auth/email-otp/verify`
with `OTP_PURPOSE_NOT_SUPPORTED`; `PASSWORD_RESET` there gets `OTP_PURPOSE_REQUIRES_CONFIRM`.
Both return 400 before charging an attempt. `LOGIN_MFA` is not a valid purpose. `/auth/login/platform`
and `/auth/register-store` do not request OTPs. `OTP_REQUIRE_EMAIL_VERIFIED` can gate tenant password
login; it does not introduce an OTP login step.

**Request responses:** `200 { success: true, resendCooldownSeconds }` does not promise delivery.
Unknown emails (no challenge or mail), cooldown/window limits, concurrent requests that lose the
race, and SMTP failure all return that same body. Issuance counts against the limit even if SMTP fails.
Redis errors on explicit request, verify or reset-confirm return `503 OTP_STORAGE_UNAVAILABLE`.
For an unknown user, a scoped probe checks storage and command permissions without creating keys;
with healthy storage, verification returns `400 OTP_INVALID`. The separate HTTP throttle can return 429: request and
verify allow 5 per minute each; reset-confirm allows 10.

## Redis lifecycle

[EmailOtpService](email-otp.service.ts) looks up the submitted email as-is in the tenant user table.
[OtpRedisService](otp-redis.service.ts) builds keys using the immutable account ID and **stored** email:

```text
accountHash = hex(sha256(userId + ":" + storedEmail.trim().toLowerCase()))
otp:tenant_<numeric id>:<kebab-purpose>:<accountHash>
otp:platform:<kebab-purpose>:<accountHash>
```

The digest is not `sha256(normalizedEmail)` alone: SQL email lookup is case-sensitive, so distinct
accounts could otherwise share a challenge and resend budget. Purposes are `email-verification`,
`password-reset` or `sensitive-action`. `platform` is a storage namespace, not a route. See the
[OTP settings](../../../README.md#email-and-otp) for the TTL, attempt and send-limit variables.

| Key | Contents | Retention |
| --- | --- | --- |
| Base key (active) | Generation UUID, `codeHash`, `createdAt`, `attempts` and `maxAttempts` at issue. No raw email or plaintext code. | `OTP_TTL_SECONDS`, then explicit legacy `OTP_EXPIRATION_SECONDS` if unset, otherwise 300 seconds. Deleted immediately on consumption or lockout. |
| Base key + `:state` | Only bounded send timestamps, latest generation ID, expiry and status. The key binds the owner; the value holds neither a raw owner ID nor a verifier. | From issuance: `max(cooldown, activeTTL + requestWindow)`. Attempts and consumption do not extend it. |

1. **Issue or resend.** Generate a cryptographically random, zero-padded code (default 6 digits).
   Its verifier is `HMAC-SHA256(OTP_HASH_SECRET, "<base key>:<generation UUID>:<code>")`.
   The base key binds the immutable user ID, so a replacement account cannot use the old code.
2. **Limit and replace.** A [Lua script](otp-redis.scripts.ts) uses Redis time to check the cooldown
   (default 60 seconds) and rolling send limit (default 5 per 3600 seconds), and replaces the active
   generation atomically. Only then is the code sent. Resend gives it a fresh TTL; consuming or
   deleting it does not reset the send budget.
3. **Verify once.** Node compares HMACs with `timingSafeEqual`. Redis rechecks the account key's generation:
   a stale comparison cannot consume a replacement. A wrong code returns `OTP_INVALID` without
   extending TTL. The last allowed mismatch (default 5) deletes the verifier and still returns
   `OTP_INVALID`; later tries get `OTP_TOO_MANY_ATTEMPTS` until code expiry, then `OTP_EXPIRED`.
4. **Forget.** While `:state` remains for that generation, expiry reports `OTP_EXPIRED` and a replay
   after consumption reports `OTP_ALREADY_USED`. Once `:state` expires, an old code returns
   `OTP_INVALID`, like a missing challenge. There is no permanent history or cleanup worker.

## Security audit

- **SQL retention.** Legacy `otp_challenges` rows held email, user ID, purpose, HMAC, attempts and
  timestamps, not plaintext codes. Expiry prevented use but no worker removed expired or used rows.
- **SQL send-limit race.** The row lock serialized verification; the partial unique index allowed
  one unconsumed challenge per user/purpose. Neither protected the cooldown lookup or window count:
  both ran before the replacement transaction, so concurrent requests could pass stale limits.
- **Email logging.** The old `LogEmailTransport` passed the whole message as a second logger argument,
  including the code in text and HTML. The [log transport](../email/transports/log-email.transport.ts)
  now emits only `email queued`; [SMTP](../email/transports/smtp-email.transport.ts) logs a fixed
  failure event, not provider errors or bodies. The memory transport retains messages for tests only.
- **Historical exposure.** Legacy TypeORM query/error logs may contain email addresses or HMACs in
  SQL parameters. Redis TTLs do not erase old logs or backups; restrict access and review retention
  and deletion under policy. The account digest avoids a raw address in Redis, but is not anonymous.
- **Unchanged template risk.** The [HTML email template](../email/templates/otp-email.template.ts)
  inserts the tenant-supplied display name without HTML escaping. Treat it as untrusted text in a
  separate template fix; this storage migration does not change email content.

## Operations and rollout

- **Connection and capacity.** Use standalone Redis 7+ at `REDIS_URL` and the same `OTP_HASH_SECRET`
  on every API replica. OTP reuses the response cache's ioredis command client even with `CACHE_ENABLED=false`.
  The Lua scripts check `INFO memory`: allow `INFO` in the client ACL and set `maxmemory-policy noeviction`.
  An evicting policy or rejected write fails closed. Size `maxmemory` for OTPs and cache entries;
  monitor headroom, rejected writes/OOM and OTP 503s. A successful `PING` is not a write check.
- **Persistence and logs.** Disable RDB saves and AOF; start with a clean data directory, as Compose
  does with `/data` on tmpfs. Never restore old snapshots or promote stale state: a consumed code
  could become active again. If freshness is uncertain, pause OTP traffic, isolate the old store and
  rotate `OTP_HASH_SECRET` across all replicas before resuming on clean Redis. Restart loses codes
  and counters; users need fresh codes. Never use `FLUSHDB`/`FLUSHALL` on the shared database.
  Keep command arguments out of `SLOWLOG` (disabled in Compose), `MONITOR`, ioredis debug output
  and APM traces: they can contain verifiers. Never log codes or message bodies.
- **Cutover.** Start with a fresh OTP namespace. Stop SQL issuance (including registration), drain
  in-flight work and wait out the longest deployed TTL, cooldown and request window from last issue.
  Switch the whole fleet together; do not copy challenges or serve SQL and Redis OTPs in parallel.
  Verify cross-replica issue, consumption, replay rejection and password reset before retiring tables.
- **Contract and rollback.** Ordinary migrations and provisioning leave the legacy table unused.
  Retirement is opt-in per registered tenant and refuses live SQL challenges. Before rolling back,
  drain Redis codes and limits; restore the **empty** table on every contracted tenant before starting
  any SQL replica. Follow the [PostgreSQL OTP retirement runbook](../../database/MIGRATIONS.md#postgresql-otp-retirement)
  for exact commands, checks and ordering in both directions.
