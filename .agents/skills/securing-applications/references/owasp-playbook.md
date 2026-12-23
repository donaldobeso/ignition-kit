# OWASP Top 10 Defensive Playbook & Cryptographic Storage

This reference establishes concrete, polyglot implementation patterns mitigating the most critical web application vulnerabilities (OWASP Top 10), file upload security, and defines standards for cryptographic password hashing and cookie hardening.

---

## 1. Injection Mitigations (SQLi & Command Injection)

Never construct queries or shell commands via string concatenation, string formatting, or template literals. Always bind inputs via parameterized queries or query builders:

### Parameterized SQL Query Patterns (Polyglot)

```typescript
// TypeScript (pg / node-postgres) — Parameterized
const query = 'SELECT id, email, role FROM users WHERE email = $1 AND status = $2';
const result = await db.query(query, [userEmail, 'active']);
```

```python
# Python (psycopg3) — Parameterized
cursor.execute(
    "SELECT id, email, role FROM users WHERE email = %s AND status = %s",
    (user_email, "active")
)
```

```go
// Go (database/sql) — Parameterized
row := db.QueryRowContext(ctx, "SELECT id, email, role FROM users WHERE email = $1 AND status = $2", userEmail, "active")
```

---

## 2. Broken Object-Level Authorization (IDOR / BOLA)

Insecure Direct Object References occur when an application accepts user input (such as an ID) to access an object without validating user ownership or tenant authorization.

### The Mandatory Tenant-Scoping Pattern
Every database query that retrieves or mutates user-scoped records must enforce tenant ownership in the query itself:

```sql
-- VULNERABLE: Attacker can access any invoice by guessing or enumerating the ID
SELECT * FROM invoices WHERE id = :invoice_id;

-- SECURE: Scoped strictly to the authenticated session context
SELECT * FROM invoices 
WHERE id = :invoice_id 
  AND organization_id = :current_user_org_id;
```

In Supabase / PostgreSQL architectures, enforce this at the database engine layer via **Row-Level Security (RLS)**:
```sql
CREATE POLICY "Users can only modify their own appointments" 
ON appointments 
FOR UPDATE 
TO authenticated 
USING (user_id = auth.uid()) 
WITH CHECK (user_id = auth.uid());
```

---

## 3. Server-Side Request Forgery (SSRF) Defense

When an application fetches remote resources based on user-supplied URLs (e.g., webhook testing, link previews, avatars), attackers probe internal networks or cloud metadata.

### Outbound URL Validation Checklist
Before executing an HTTP request to any external endpoint:
1. **Scheme Validation:** Allow only `https:` (and optionally `http:` for local testing). Reject `file:`, `gopher:`, `ftp:`.
2. **DNS Resolution & IP Inspection:** Resolve hostname to IP address before connecting.
3. **Block Prohibited Subnets:**
   - Loopback: `127.0.0.0/8`, `::1`
   - Private RFC 1918: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`
   - Cloud Metadata Services: `169.254.169.254`, `169.254.0.0/16`, `fe80::/10`
   - Carrier-Grade NAT: `100.64.0.0/10`
4. **Pin IP on Request:** Connect directly to the validated IP via custom socket `lookup` to prevent DNS Rebinding TOCTOU attacks.

---

## 4. Cross-Site Scripting (XSS) & Content Security Policy (CSP)

Modern frameworks (React, Vue, Svelte) encode interpolated text by default. XSS vulnerabilities emerge when developers bypass framework protections:

### Safe Rendering Rules
- **Ban Unsafe HTML Bypasses:** Strictly prohibit `dangerouslySetInnerHTML`, `v-html`, or element `.innerHTML` with untrusted data.
- **Sanitize When Necessary:** If HTML must be rendered, parse and sanitize strictly via an audited library (e.g., `DOMPurify` / `sanitize-html`).
- **Deploy Nonce-Based CSP:**
  ```http
  Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-rAnd0m123'; object-src 'none'; base-uri 'self';
  ```

---

## 5. Cross-Site Request Forgery (CSRF) Defense

Browsers automatically attach ambient credentials (cookies) to cross-origin requests unless restricted:

### The Defense Matrix
1. **Primary Defense:** Set `SameSite=Lax` on all session cookies (blocks cross-site state-changing POST requests).
2. **API Defense:** Enforce custom headers (`X-Requested-With` or `Authorization: Bearer`). Cross-origin websites cannot inject custom headers without an explicit CORS preflight check.
3. **Forms Defense (Double-Submit Token):** For server-rendered forms, include a cryptographically random token in a hidden form field validated against an encrypted cookie.

---

## 6. File Upload Defense & Path Traversal Containment

User-supplied file uploads present multiple critical attack vectors: arbitrary file execution, directory traversal overwrite (`/etc/cron.d/`), zip slip, and DoS disk exhaustion.

```typescript
// lib/security/file-upload.ts
import path from 'node:path';
import crypto from 'node:crypto';
import fs from 'node:fs';

const UPLOAD_ROOT = path.resolve(process.env.UPLOAD_DIR || '/var/app/uploads');
const ALLOWED_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.pdf']);

// Magic byte signatures (file headers)
const MAGIC_BYTES: Record<string, number[]> = {
  '.png': [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A],
  '.jpg': [0xFF, 0xD8, 0xFF],
  '.jpeg': [0xFF, 0xD8, 0xFF],
  '.pdf': [0x25, 0x50, 0x44, 0x46] // %PDF
};

export function validateMagicBytes(buffer: Buffer, extension: string): boolean {
  const expected = MAGIC_BYTES[extension];
  if (!expected || buffer.length < expected.length) return false;
  return expected.every((byte, idx) => buffer[idx] === byte);
}

export function generateSafeUploadPath(originalFilename: string): string {
  // 1. Sanitize extension: normalize lowercase, reject colons (NTFS ADS) or null bytes
  const ext = path.extname(originalFilename).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext) || originalFilename.includes(':') || originalFilename.includes('\0')) {
    throw new Error('Unsupported or malicious file extension');
  }

  // 2. Discard user filename: generate cryptographically secure random UUID
  const randomKey = crypto.randomUUID();
  const safeFilename = `${randomKey}${ext}`;

  // 3. Strict directory traversal prefix containment check
  const destination = path.resolve(UPLOAD_ROOT, safeFilename);
  if (!destination.startsWith(UPLOAD_ROOT + path.sep)) {
    throw new Error('Directory traversal attempt detected');
  }

  return destination;
}
```

### Invariant Rules for File Uploads:
- **Never Use Client Filename on Disk:** Discard original filenames; store files using server-generated UUIDs.
- **Store Outside Webroot:** Never store uploads in public web-accessible directories (`public/`, `static/`). Serve via authenticated, streamed download controllers.
- **Sniff Magic Bytes:** Do not rely on client-provided `Content-Type` header. Read the first 4–16 bytes from the incoming stream to verify file signature before persistence.

---

## 7. Cryptographic Password Hashing Standards

Never use general-purpose hash functions (MD5, SHA-1, SHA-256, SHA-512) for credentials. General-purpose hashes are designed for high throughput and can be cracked via modern GPUs at rates of billions per second.

### Approved Password Hashing Algorithms

| Algorithm | Recommended Configuration Parameters | Status |
| :--- | :--- | :--- |
| **Argon2id** (Preferred) | Memory cost: 64MB (`m=65536`), Time cost: 3 iterations (`t=3`), Parallelism: 4 (`p=4`). | State-of-the-art memory-hard KDF. Winner of Password Hashing Competition. |
| **scrypt** (Native Node Alternative) | N=32768 (32MB), r=8, p=1, keylen=64. | Native `node:crypto` zero-dependency memory-hard KDF. |
| **bcrypt** (Alternative) | Work factor / Cost: >= 12. | Battle-tested, widely supported in legacy and modern stacks. |
