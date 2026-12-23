# Authentication, Token Lifecycles & Rate Limiting

Authentication and session integrity form the frontline of application security. This reference codifies production-grade OAuth2/OIDC PKCE flows, asymmetric JWT verification, single-use refresh token rotation with reuse detection, native `scrypt` password hashing, and multi-tier sliding-window rate limiting.

---

## 1. Modern Token Architecture & Lifecycles

In modern distributed systems, divide credentials into two distinct operational classes:

```text
[Access Token]  ──> Short-lived (5–15 mins). Self-contained JWT. Validated statelessly.
[Refresh Token] ──> Long-lived (7–30 days). Opaque random string. Stored in database.
```

### Single-Use Refresh Token Rotation (RTR) with Reuse Detection
Never allow a refresh token to be reused. When a client requests a new access token:
1. Verify the provided refresh token against the database.
2. **If already used or invalid:** A security breach has occurred (token theft). **Immediately revoke the entire token family (all refresh tokens issued for that session/user)**, terminating all active logins.
3. **If valid:** Mark the current refresh token as `consumed`, issue a brand-new refresh token and access token in the same transaction, and return them to the client.

```sql
CREATE TABLE refresh_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id UUID NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash VARCHAR(64) NOT NULL UNIQUE,
  is_revoked BOOLEAN NOT NULL DEFAULT FALSE,
  consumed_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_refresh_token_family ON refresh_tokens(family_id, user_id);
```

---

## 2. OAuth 2.0 / OIDC Authorization Code Flow with PKCE

For Single Page Applications (SPAs) and mobile clients, always use the **Authorization Code Flow with Proof Key for Code Exchange (PKCE)** (RFC 7636).

### PKCE Generation Algorithm (Native Web Crypto)
```typescript
// 1. Generate high-entropy code_verifier (43-128 characters)
export function generateCodeVerifier(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

// 2. Generate code_challenge = Base64URL(SHA256(code_verifier))
export async function generateCodeChallenge(verifier: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(verifier);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}
```

---

## 3. Asymmetric JWT Verification & Claims Validation

Prefer asymmetric signing algorithms (**EdDSA**, **ES256**, or **RS256**) over symmetric shared secrets (**HS256**). Asymmetric keys allow public API services to verify tokens without possessing the private key needed to forge them.

### Mandatory Claims Verification Rules
Every token validation must strictly enforce:
1. **Signature Integrity:** Cryptographic signature verified against the identity provider's public key or JWKS endpoint.
2. **Expiration (`exp`):** Token must not be expired (reject if `exp < now`).
3. **Not Before (`nbf`):** Token must be active (reject if `nbf > now`).
4. **Issuer (`iss`):** Must match the exact authorized authentication server domain.
5. **Audience (`aud`):** Must match the specific API audience identifier.

```typescript
import { jwtVerify, createRemoteJWKSet } from 'jose';

const JWKS = createRemoteJWKSet(new URL('https://auth.example.com/.well-known/jwks.json'));

export async function verifyAccessToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: 'https://auth.example.com/',
      audience: 'https://api.example.com/',
      algorithms: ['ES256', 'EdDSA'],
    });

    return { valid: true, userId: payload.sub, claims: payload };
  } catch (err: any) {
    return { valid: false, error: err.message };
  }
}
```

---

## 4. Native Password Hashing with `node:crypto` (`scrypt`)

To eliminate native C++ compilation dependencies (`node-gyp`, Python, gcc) while adhering to OWASP Password Storage guidelines, use Node.js's built-in `crypto.scrypt` with memory-hard parameters:

```typescript
// lib/auth/password.ts
import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(crypto.scrypt);

// OWASP Recommended scrypt Parameters: N=32768 (32 MiB), r=8, p=1, keylen=64
const SCRYPT_PARAMS = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const KEY_LENGTH = 64;

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = (await scryptAsync(password, salt, KEY_LENGTH, SCRYPT_PARAMS)) as Buffer;
  return `$scrypt$N=${SCRYPT_PARAMS.N},r=${SCRYPT_PARAMS.r},p=${SCRYPT_PARAMS.p}$${salt}$${derivedKey.toString('hex')}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split('$');
  if (parts.length !== 5 || parts[1] !== 'scrypt') return false;

  const [, , paramStr, salt, hashHex] = parts;
  const expectedBuffer = Buffer.from(hashHex, 'hex');

  // Parse N, r, p parameters
  const params: Record<string, number> = {};
  paramStr.split(',').forEach(pair => {
    const [k, v] = pair.split('=');
    params[k] = parseInt(v, 10);
  });

  const options = { N: params.N, r: params.r, p: params.p, maxmem: 64 * 1024 * 1024 };
  const actualBuffer = (await scryptAsync(password, salt, expectedBuffer.length, options)) as Buffer;

  // Enforce constant-time comparison to eliminate timing side channels
  return crypto.timingSafeEqual(expectedBuffer, actualBuffer);
}
```

---

## 5. Multi-Tier Sliding-Window Rate Limiting

Avoid fixed-window limiters; they allow 2x traffic bursts across boundary resets. Implement **Sliding-Window Counters**:

### Rate Limiting Hierarchy
- **Tier 1 (Global Edge/IP):** Protects infrastructure against scraping and volumetric DDoS (e.g., 120 requests/minute per IP).
- **Tier 2 (Sensitive Auth Endpoints):** Protects `/auth/login`, `/auth/forgot-password`, and `/auth/register` against credential stuffing (e.g., 5 attempts/15 minutes per IP + username).

### Sliding-Window Counter Algorithm
```typescript
interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
}

export class SlidingWindowRateLimiter {
  private requests: Map<string, number[]> = new Map();

  check(key: string, config: RateLimitConfig): { allowed: boolean; remaining: number; retryAfterSec?: number } {
    const now = Date.now();
    const windowStart = now - config.windowMs;

    const timestamps = (this.requests.get(key) || []).filter(ts => ts > windowStart);

    if (timestamps.length >= config.maxRequests) {
      const oldestTimestamp = timestamps[0];
      const retryAfterSec = Math.ceil((oldestTimestamp + config.windowMs - now) / 1000);
      return { allowed: false, remaining: 0, retryAfterSec };
    }

    timestamps.push(now);
    this.requests.set(key, timestamps);
    return { allowed: true, remaining: config.maxRequests - timestamps.length };
  }
}
```
When `allowed` is false, respond immediately with:
```http
HTTP/1.1 429 Too Many Requests
Retry-After: 35
Content-Type: application/problem+json

{
  "type": "https://api.example.com/errors/rate-limit-exceeded",
  "title": "Too Many Requests",
  "status": 429,
  "detail": "Rate limit quota exceeded. Retry in 35 seconds."
}
```
